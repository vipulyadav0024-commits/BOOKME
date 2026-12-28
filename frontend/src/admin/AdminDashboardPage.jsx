import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banknote, CalendarCheck2, Landmark, LogOut, Percent, RefreshCcw, Users, Wallet } from 'lucide-react';
import Logo from '../components/Logo';
import { Badge, Button, Card, EmptyState, Modal, Skeleton, Stat } from '../components/ui';
import { getAdminDashboard, updateWithdrawalStatus } from '../api/admin';
import { errorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatMoney } from '../lib/format';

const TONE = { pending: 'amber', processing: 'blue', paid: 'green', rejected: 'red' };
const stamp = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState(null); // { withdrawal, status }
  const [busy, setBusy] = useState(false);

  const logout = useCallback(() => {
    localStorage.removeItem('adminToken');
    navigate('/admin/login', { replace: true });
  }, [navigate]);

  const load = useCallback(() => {
    setLoading(true);
    getAdminDashboard()
      .then(({ data: d }) => setData(d))
      .catch((e) => {
        if (e.response?.status === 401 || e.response?.status === 403) return logout();
        toast.error(errorMessage(e, 'Could not load admin data'));
      })
      .finally(() => setLoading(false));
  }, [logout, toast]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const handler = (e) => e.detail?.admin && logout();
    window.addEventListener('bookme:unauthorized', handler);
    return () => window.removeEventListener('bookme:unauthorized', handler);
  }, [logout]);

  const confirmAction = async () => {
    setBusy(true);
    try {
      const { data: res } = await updateWithdrawalStatus(action.withdrawal._id, { status: action.status });
      setData((prev) => ({
        ...prev,
        summary: res.summary || prev.summary,
        withdrawals: prev.withdrawals.map((w) => (w._id === res.withdrawal._id ? res.withdrawal : w)),
      }));
      toast.success(res.message);
      setAction(null);
    } catch (e) {
      toast.error(errorMessage(e, 'Could not update withdrawal'));
    } finally {
      setBusy(false);
    }
  };

  const s = data?.summary;

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 lg:px-8">
          <div className="flex items-center gap-3"><Logo to="/admin" /><Badge tone="violet">Admin</Badge></div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" icon={RefreshCcw} onClick={load}>Refresh</Button>
            <Button size="sm" variant="ghost" icon={LogOut} onClick={logout}>Log out</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-5 py-8 lg:px-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Platform overview</h1>
          <p className="mt-1 text-sm text-slate-500">Revenue, provider balances and withdrawal requests.</p>
        </div>

        {loading && !data ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}</div>
        ) : s && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat icon={Users} label="Providers" value={s.users} />
            <Stat icon={CalendarCheck2} tone="blue" label="Bookings" value={s.bookings} sub={`${s.paidBookings} paid`} />
            <Stat icon={Banknote} tone="green" label="Gross revenue" value={formatMoney(s.grossRevenue)} sub="Paid bookings" />
            <Stat icon={Percent} tone="amber" label="Platform fees earned" value={formatMoney(s.platformFees)} />
            <Stat icon={Wallet} label="Provider payouts" value={formatMoney(s.providerPayouts)} sub="Total owed to providers" />
            <Stat icon={Landmark} tone="blue" label="Users' available" value={formatMoney(s.usersAvailableBalance)} />
            <Stat icon={Wallet} tone="amber" label="Pending withdrawals" value={formatMoney(s.pendingWithdrawals)} />
            <Stat icon={Landmark} tone="green" label="Paid out" value={formatMoney(s.paidWithdrawals)} />
          </div>
        )}

        <Card className="overflow-hidden">
          <div className="border-b border-slate-100 p-5"><h2 className="text-lg font-extrabold">Withdrawal requests</h2></div>
          {!data?.withdrawals?.length ? (
            <EmptyState icon={Landmark} title="No withdrawals yet" text="Requests from providers will show up here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <tr><th className="px-5 py-3">Provider</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Payout to</th><th className="px-5 py-3">Requested</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.withdrawals.map((w) => {
                    const final = w.status === 'paid' || w.status === 'rejected';
                    const snap = w.payoutSnapshot || {};
                    return (
                      <tr key={w._id} className="align-top">
                        <td className="px-5 py-4"><p className="font-bold">{w.userId?.businessName || w.userId?.name}</p><p className="text-xs text-slate-500">{w.userId?.email}</p></td>
                        <td className="px-5 py-4 font-extrabold">{formatMoney(w.amount)}</td>
                        <td className="px-5 py-4 text-xs text-slate-600"><p className="font-semibold">{snap.accountHolderName}</p><p>{snap.upiId || (snap.accountLast4 && `${snap.bankName || 'Bank'} ••${snap.accountLast4}`)}</p>{snap.ifsc && <p>{snap.ifsc}</p>}</td>
                        <td className="px-5 py-4 text-xs text-slate-500">{stamp(w.createdAt)}</td>
                        <td className="px-5 py-4"><Badge tone={TONE[w.status]}>{w.status}</Badge></td>
                        <td className="px-5 py-4">
                          {!final && (
                            <div className="flex justify-end gap-1.5">
                              {w.status === 'pending' && <Button size="sm" variant="secondary" onClick={() => setAction({ withdrawal: w, status: 'processing' })}>Processing</Button>}
                              <Button size="sm" onClick={() => setAction({ withdrawal: w, status: 'paid' })}>Mark paid</Button>
                              <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setAction({ withdrawal: w, status: 'rejected' })}>Reject</Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 p-5"><h2 className="text-lg font-extrabold">Providers</h2></div>
            <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
              {data?.users?.map((u) => (
                <li key={u._id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0"><p className="truncate text-sm font-bold">{u.businessName || u.name}</p><p className="truncate text-xs text-slate-500">{u.email}</p></div>
                  <Badge tone={u.payoutDetails?.isComplete ? 'green' : 'slate'}>{u.payoutDetails?.isComplete ? 'Payout set' : 'No payout'}</Badge>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 p-5"><h2 className="text-lg font-extrabold">Recent paid bookings</h2></div>
            {!data?.recentBookings?.length ? <EmptyState icon={Banknote} title="No paid bookings yet" /> : (
              <ul className="divide-y divide-slate-100">
                {data.recentBookings.map((b) => (
                  <li key={b._id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0"><p className="truncate text-sm font-bold">{b.serviceId?.name} · {b.customerName}</p><p className="truncate text-xs text-slate-500">{b.userId?.businessName || b.userId?.name}</p></div>
                    <p className="text-sm font-extrabold">{formatMoney(b.amount)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </main>

      <Modal
        open={Boolean(action)}
        onClose={() => setAction(null)}
        size="sm"
        title={action ? `Mark as ${action.status}?` : ''}
        description={action ? `${formatMoney(action.withdrawal.amount)} for ${action.withdrawal.userId?.businessName || action.withdrawal.userId?.name}` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAction(null)}>Cancel</Button>
            <Button variant={action?.status === 'rejected' ? 'danger' : 'primary'} loading={busy} onClick={confirmAction}>Confirm</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          {action?.status === 'rejected' && 'The funds are returned to the provider\'s wallet. '}
          {action?.status === 'paid' && 'Only confirm after you have actually transferred the money. '}
          Paid and rejected withdrawals cannot be changed afterwards.
        </p>
      </Modal>
    </div>
  );
}
