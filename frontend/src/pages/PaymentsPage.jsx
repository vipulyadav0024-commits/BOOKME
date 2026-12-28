import { useCallback, useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Banknote, Clock, Landmark, ShieldCheck, Wallet } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Skeleton, Stat } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { getPaymentOverview, requestWithdrawal, updatePayoutDetails } from '../api/payments';
import { errorMessage } from '../api/client';
import { art } from '../lib/assets';
import { formatMoney } from '../lib/format';

const WITHDRAWAL_TONE = { pending: 'amber', processing: 'blue', paid: 'green', rejected: 'red' };
const TX_LABEL = { booking_payout: 'Booking payout', withdrawal_hold: 'Withdrawal requested', withdrawal_reversal: 'Withdrawal returned' };
const formatStamp = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function PaymentsPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [payout, setPayout] = useState({ accountHolderName: '', bankName: '', accountNumber: '', ifsc: '', upiId: '' });
  const [savingPayout, setSavingPayout] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  const load = useCallback(() => {
    getPaymentOverview()
      .then(({ data: d }) => {
        setData(d);
        const p = d.payoutDetails || {};
        setPayout((prev) => ({ ...prev, accountHolderName: p.accountHolderName || '', bankName: p.bankName || '', ifsc: p.ifsc || '', upiId: p.upiId || '' }));
      })
      .catch((e) => toast.error(errorMessage(e, 'Could not load payments')));
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const savePayout = async (e) => {
    e.preventDefault();
    setSavingPayout(true);
    try {
      await updatePayoutDetails(payout);
      toast.success('Payout details saved');
      setPayout((p) => ({ ...p, accountNumber: '' }));
      load();
    } catch (err) {
      toast.error(errorMessage(err, 'Could not save payout details'));
    } finally {
      setSavingPayout(false);
    }
  };

  const withdraw = async (e) => {
    e.preventDefault();
    setWithdrawing(true);
    try {
      await requestWithdrawal(Math.round(Number(amount) * 100));
      toast.success('Withdrawal requested. We will process it shortly.');
      setWithdrawOpen(false);
      setAmount('');
      load();
    } catch (err) {
      toast.error(errorMessage(err, 'Could not request withdrawal'));
    } finally {
      setWithdrawing(false);
    }
  };

  const wallet = data?.wallet;
  const complete = data?.payoutDetails?.isComplete;
  const min = (data?.minWithdrawal || 10000) / 100;

  return (
    <>
      <PageHeader
        eyebrow="Payments"
        title="Track earnings and withdraw"
        text={`Customer payments are collected by the platform. A ${wallet?.platformFeePercent ?? 10}% fee is deducted and the rest lands in your wallet.`}
        image={art.P3}
        action={<Button icon={Wallet} disabled={!wallet?.available} onClick={() => setWithdrawOpen(true)}>Withdraw funds</Button>}
      />

      {!data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36" />)}</div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat icon={Wallet} tone="green" label="Available" value={formatMoney(wallet.available)} sub="Ready to withdraw" />
            <Stat icon={Banknote} label="Total earned" value={formatMoney(wallet.earned)} sub="After platform fee" />
            <Stat icon={Clock} tone="amber" label="Pending payout" value={formatMoney(wallet.pending)} sub="Requested, not yet paid" />
            <Stat icon={Landmark} tone="blue" label="Withdrawn" value={formatMoney(wallet.withdrawn)} sub="Paid to your account" />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold">Payout details</h2>
                {complete ? <Badge tone="green"><ShieldCheck size={12} /> Complete</Badge> : <Badge tone="amber">Required</Badge>}
              </div>
              <p className="mt-1 text-sm text-slate-500">Add a UPI ID or a bank account. Full account numbers are never stored, only the last 4 digits.</p>
              <form onSubmit={savePayout} className="mt-5 space-y-4">
                <Input label="Account holder name" value={payout.accountHolderName} onChange={(e) => setPayout({ ...payout, accountHolderName: e.target.value })} required />
                <Input label="UPI ID" placeholder="name@bank" value={payout.upiId} onChange={(e) => setPayout({ ...payout, upiId: e.target.value })} />
                <div className="relative py-1 text-center text-xs font-bold uppercase tracking-widest text-slate-300 before:absolute before:left-0 before:top-1/2 before:h-px before:w-[42%] before:bg-slate-200 after:absolute after:right-0 after:top-1/2 after:h-px after:w-[42%] after:bg-slate-200">or</div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Bank name" value={payout.bankName} onChange={(e) => setPayout({ ...payout, bankName: e.target.value })} />
                  <Input label="IFSC" value={payout.ifsc} onChange={(e) => setPayout({ ...payout, ifsc: e.target.value.toUpperCase() })} />
                </div>
                <Input label="Account number" inputMode="numeric" placeholder={data.payoutDetails?.accountLast4 ? `•••• ${data.payoutDetails.accountLast4}` : ''} value={payout.accountNumber} onChange={(e) => setPayout({ ...payout, accountNumber: e.target.value })} />
                <Button type="submit" loading={savingPayout} className="w-full">Save payout details</Button>
              </form>
            </Card>

            <div className="space-y-6">
              <Card className="p-6">
                <h2 className="text-lg font-extrabold">Withdrawals</h2>
                {data.withdrawals.length === 0 ? (
                  <EmptyState icon={Landmark} title="No withdrawals yet" text="Requests will appear here with their status." />
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100">
                    {data.withdrawals.map((w) => (
                      <li key={w._id} className="flex items-center justify-between gap-3 py-3.5">
                        <div>
                          <p className="text-sm font-bold">{formatMoney(w.amount)}</p>
                          <p className="text-xs text-slate-500">{formatStamp(w.createdAt)}{w.adminNote ? ` · ${w.adminNote}` : ''}</p>
                        </div>
                        <Badge tone={WITHDRAWAL_TONE[w.status]}>{w.status}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="p-6">
                <h2 className="text-lg font-extrabold">Wallet activity</h2>
                {data.transactions.length === 0 ? (
                  <EmptyState icon={Wallet} title="No activity yet" text="Paid bookings credit your wallet automatically." />
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100">
                    {data.transactions.map((t) => {
                      const credit = t.type !== 'withdrawal_hold';
                      return (
                        <li key={t._id} className="flex items-center gap-3 py-3.5">
                          <span className={`grid h-9 w-9 place-items-center rounded-xl ${credit ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                            {credit ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold">{TX_LABEL[t.type]}</p>
                            <p className="truncate text-xs text-slate-500">{t.description} · {formatStamp(t.createdAt)}</p>
                          </div>
                          <p className={`text-sm font-extrabold ${credit ? 'text-emerald-600' : 'text-slate-700'}`}>{credit ? '+' : '−'}{formatMoney(t.amount)}</p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </div>
          </div>
        </>
      )}

      <Modal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        size="sm"
        title="Withdraw funds"
        description={`Available: ${formatMoney(wallet?.available || 0)} · Minimum ₹${min}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setWithdrawOpen(false)}>Cancel</Button>
            <Button type="submit" form="withdraw-form" loading={withdrawing}>Request withdrawal</Button>
          </>
        }
      >
        <form id="withdraw-form" onSubmit={withdraw} className="space-y-3">
          {!complete && <p className="rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-800">Add your payout details first, then come back to withdraw.</p>}
          <Input label="Amount (₹)" type="number" min={min} max={(wallet?.available || 0) / 100} step="1" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          <button type="button" onClick={() => setAmount(String(Math.floor((wallet?.available || 0) / 100)))} className="text-xs font-bold text-brand-700 hover:underline">Withdraw everything</button>
        </form>
      </Modal>
    </>
  );
}
