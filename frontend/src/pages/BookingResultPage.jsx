import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BadgeCheck, CalendarPlus, Clock, XCircle } from 'lucide-react';
import Logo from '../components/Logo';
import { Button, Spinner } from '../components/ui';
import { cancelPublicBookingPayment, getBookingStatus } from '../api/public';
import { errorMessage } from '../api/client';
import { formatDateLong, formatPrice, formatTime } from '../lib/format';

function Shell({ children }) {
  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-5 py-10">
      <div className="w-full max-w-lg">
        <Logo className="mb-8 flex justify-center" />
        <div className="animate-fade-up rounded-[2rem] border border-slate-200 bg-white p-8 text-center shadow-card sm:p-10">{children}</div>
      </div>
    </div>
  );
}

function Success({ sessionId, slug }) {
  const [state, setState] = useState({ loading: true, booking: null, error: '' });

  useEffect(() => {
    if (!sessionId) {
      setState({ loading: false, booking: null, error: 'Missing payment session.' });
      return;
    }
    getBookingStatus({ session_id: sessionId })
      .then(({ data }) => setState({ loading: false, booking: data.booking, error: '' }))
      .catch((e) => setState({ loading: false, booking: null, error: errorMessage(e, 'We could not confirm your payment.') }));
  }, [sessionId]);

  if (state.loading) {
    return (
      <Shell>
        <Spinner className="mx-auto h-9 w-9" />
        <h1 className="mt-5 text-xl font-extrabold">Confirming your payment…</h1>
        <p className="mt-1 text-sm text-slate-500">This only takes a moment. Please don&apos;t close this tab.</p>
      </Shell>
    );
  }

  if (state.error) {
    return (
      <Shell>
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-rose-50 text-rose-600"><XCircle size={32} /></span>
        <h1 className="mt-5 text-2xl font-extrabold">We couldn&apos;t confirm that booking</h1>
        <p className="mt-2 text-slate-500">{state.error}</p>
        {slug && <Link to={`/book/${slug}`} className="mt-7 inline-block"><Button>Try booking again</Button></Link>}
      </Shell>
    );
  }

  const { booking } = state;
  return (
    <Shell>
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600"><BadgeCheck size={34} /></span>
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight">Payment received. You&apos;re booked!</h1>
      <p className="mt-2 text-slate-500">A confirmation email is on its way to <b className="text-slate-700">{booking.customerEmail}</b>.</p>
      <dl className="mt-7 divide-y divide-slate-100 rounded-2xl bg-slate-50 px-5 text-left text-sm">
        {[
          ['Service', booking.serviceId?.name],
          ['Date', formatDateLong(booking.date)],
          ['Time', `${formatTime(booking.startTime)} – ${formatTime(booking.endTime)}`],
          ['Paid', formatPrice((booking.amount || 0) / 100)],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-bold">{v}</dd></div>
        ))}
      </dl>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
        {booking.customerCalendarUrl && <a href={booking.customerCalendarUrl} target="_blank" rel="noreferrer"><Button icon={CalendarPlus} className="w-full">Add to Google Calendar</Button></a>}
        {slug && <Link to={`/book/${slug}`}><Button variant="secondary" className="w-full">Back to booking page</Button></Link>}
      </div>
    </Shell>
  );
}

function Cancelled({ bookingId, slug }) {
  useEffect(() => {
    if (bookingId) cancelPublicBookingPayment(bookingId).catch(() => {});
  }, [bookingId]);

  return (
    <Shell>
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-50 text-amber-600"><Clock size={32} /></span>
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight">Payment not completed</h1>
      <p className="mt-2 text-slate-500">No money was taken and no booking was created. The time slot has been released.</p>
      {slug && <Link to={`/book/${slug}`} className="mt-7 inline-block"><Button size="lg">Choose a time again</Button></Link>}
    </Shell>
  );
}

export default function BookingResultPage({ kind }) {
  const [params] = useSearchParams();
  const slug = params.get('slug');
  return kind === 'success'
    ? <Success sessionId={params.get('session_id')} slug={slug} />
    : <Cancelled bookingId={params.get('booking_id')} slug={slug} />;
}
