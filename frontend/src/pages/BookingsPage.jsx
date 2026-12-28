import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, CalendarPlus, Check, Clock, Mail, RotateCcw, Search, X } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Skeleton } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { listBookings, rescheduleBooking, updateBookingStatus } from '../api/bookings';
import { errorMessage } from '../api/client';
import { art, avatarFor } from '../lib/assets';
import { cn, formatDate, formatMoney, formatTime, todayKey } from '../lib/format';

const TABS = [
  ['all', 'All'],
  ['confirmed', 'Confirmed'],
  ['pending', 'Pending'],
  ['rescheduled', 'Rescheduled'],
  ['cancelled', 'Cancelled'],
];

const STATUS_TONE = { confirmed: 'green', pending: 'amber', cancelled: 'red' };
const PAYMENT_TONE = { paid: 'green', pending: 'amber', failed: 'red' };

export default function BookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [reschedule, setReschedule] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    return listBookings()
      .then(({ data }) => setBookings(data.bookings || []))
      .catch((e) => toast.error(errorMessage(e, 'Could not load bookings')))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => ({
    all: bookings.length,
    confirmed: bookings.filter((b) => b.status === 'confirmed').length,
    pending: bookings.filter((b) => b.status === 'pending').length,
    rescheduled: bookings.filter((b) => b.isRescheduled).length,
    cancelled: bookings.filter((b) => b.status === 'cancelled').length,
  }), [bookings]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings
      .filter((b) => (tab === 'all' ? true : tab === 'rescheduled' ? b.isRescheduled : b.status === tab))
      .filter((b) => !q || b.customerName.toLowerCase().includes(q) || b.customerEmail.includes(q) || b.serviceId?.name?.toLowerCase().includes(q))
      .sort((a, b) => `${b.date}${b.startTime}`.localeCompare(`${a.date}${a.startTime}`));
  }, [bookings, tab, query]);

  const replace = (updated) => setBookings((list) => list.map((b) => (b._id === updated._id ? updated : b)));

  const setStatus = async (booking, status, successMessage) => {
    setBusy(true);
    try {
      const { data } = await updateBookingStatus(booking._id, status);
      replace(data.booking);
      toast.success(successMessage);
      setCancelling(null);
    } catch (e) {
      toast.error(errorMessage(e, 'Could not update booking'));
    } finally {
      setBusy(false);
    }
  };

  const submitReschedule = async (e) => {
    e.preventDefault();
    const { booking, date, startTime, endTime } = reschedule;
    if (startTime >= endTime) return toast.error('End time must be after start time');
    setBusy(true);
    try {
      const { data } = await rescheduleBooking(booking._id, { date, startTime, endTime });
      replace(data.booking);
      toast.success('Booking rescheduled. The customer has been notified.');
      setReschedule(null);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not reschedule'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Bookings" title="Every appointment, in one place" text="Confirm, reschedule or cancel. Customers are emailed automatically." image={art.P7} />

      <Card className="mb-5 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto pb-1 sm:pb-0">
          {TABS.map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} className={cn('flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition', tab === key ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:bg-slate-100')}>
              {label}
              <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', tab === key ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500')}>{counts[key]}</span>
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search customer or service" className="h-10 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100" />
        </div>
      </Card>

      {loading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : visible.length === 0 ? (
        <Card><EmptyState icon={CalendarDays} title="No bookings here yet" text={query ? 'Nothing matches your search.' : 'When customers book through your link, they will appear here.'} /></Card>
      ) : (
        <div className="space-y-3">
          {visible.map((b) => {
            const isPast = b.date < todayKey();
            return (
              <Card key={b._id} className="p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <div className="flex flex-1 items-center gap-4">
                    <img src={avatarFor(b.customerAvatar)} alt="" className="h-14 w-14 rounded-2xl object-cover" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-[15px] font-extrabold">{b.customerName}</h3>
                        <Badge tone={STATUS_TONE[b.status] || 'slate'}>{b.status.replace('_', ' ')}</Badge>
                        {b.paymentStatus !== 'not_required' && <Badge tone={PAYMENT_TONE[b.paymentStatus] || 'slate'}>{b.paymentStatus}</Badge>}
                        {b.isRescheduled && <Badge tone="blue">Rescheduled</Badge>}
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 truncate text-[13px] text-slate-500"><Mail size={13} />{b.customerEmail}</p>
                      <p className="mt-0.5 text-[13px] font-semibold text-brand-700">{b.serviceId?.name || 'Service removed'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 lg:w-72 lg:justify-end">
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-bold"><CalendarDays size={14} className="text-slate-400" />{formatDate(b.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-slate-500"><Clock size={14} className="text-slate-400" />{formatTime(b.startTime)} – {formatTime(b.endTime)}</p>
                    </div>
                    {b.amount > 0 && <p className="text-lg font-extrabold">{formatMoney(b.amount)}</p>}
                  </div>
                </div>

                {b.notes && <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-600"><span className="font-bold text-slate-700">Note:</span> {b.notes}</p>}

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {b.status === 'pending' && <Button size="sm" icon={Check} onClick={() => setStatus(b, 'confirmed', 'Booking confirmed')}>Confirm</Button>}
                  {b.status !== 'cancelled' && (
                    <Button size="sm" variant="secondary" icon={RotateCcw} onClick={() => setReschedule({ booking: b, date: b.date, startTime: b.startTime, endTime: b.endTime })}>
                      Reschedule
                    </Button>
                  )}
                  {b.status === 'cancelled' && !isPast && <Button size="sm" variant="secondary" icon={RotateCcw} onClick={() => setStatus(b, 'confirmed', 'Booking restored')}>Restore</Button>}
                  {b.customerCalendarUrl && (
                    <a href={b.customerCalendarUrl} target="_blank" rel="noreferrer"><Button size="sm" variant="ghost" icon={CalendarPlus}>Calendar link</Button></a>
                  )}
                  {b.status !== 'cancelled' && <Button size="sm" variant="ghost" icon={X} className="ml-auto text-rose-600 hover:bg-rose-50" onClick={() => setCancelling(b)}>Cancel</Button>}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(reschedule)}
        onClose={() => setReschedule(null)}
        title="Reschedule booking"
        description={reschedule ? `${reschedule.booking.customerName} will be notified by email.` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReschedule(null)}>Keep current time</Button>
            <Button loading={busy} form="reschedule-form" type="submit">Save new time</Button>
          </>
        }
      >
        {reschedule && (
          <form id="reschedule-form" onSubmit={submitReschedule} className="space-y-4">
            <Input label="Date" type="date" min={todayKey()} value={reschedule.date} onChange={(e) => setReschedule({ ...reschedule, date: e.target.value })} required />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Start" type="time" value={reschedule.startTime} onChange={(e) => setReschedule({ ...reschedule, startTime: e.target.value })} required />
              <Input label="End" type="time" value={reschedule.endTime} onChange={(e) => setReschedule({ ...reschedule, endTime: e.target.value })} required />
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        size="sm"
        title="Cancel this booking?"
        description={cancelling ? `${cancelling.customerName} · ${formatDate(cancelling.date)} at ${formatTime(cancelling.startTime)}` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelling(null)}>Go back</Button>
            <Button variant="danger" loading={busy} onClick={() => setStatus(cancelling, 'cancelled', 'Booking cancelled')}>Yes, cancel it</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">The customer will receive a cancellation email and the event is removed from your Google Calendar. {cancelling?.paymentStatus === 'paid' && 'This booking was paid. Refunds must be handled in your Stripe dashboard.'}</p>
      </Modal>
    </>
  );
}
