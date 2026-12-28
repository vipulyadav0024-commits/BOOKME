import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  CalendarCheck2,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  Mail,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, Skeleton, Stat } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { listBookings } from '../api/bookings';
import { getPaymentOverview } from '../api/payments';
import { listServices } from '../api/services';
import { getAvailability } from '../api/availability';
import { art, avatarFor } from '../lib/assets';
import { cn, formatDate, formatMoney, formatTime, greeting, todayKey, toDateKey } from '../lib/format';

const RANGES = { '7d': 'Last 7 days', '30d': 'Last 30 days', '12m': 'Last 12 months' };

function buildSeries(bookings, range) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const active = bookings.filter((b) => b.status !== 'cancelled' && b.status !== 'payment_failed');

  if (range === '12m') {
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
      const value = active.filter((b) => {
        const bd = new Date(b.createdAt);
        return bd.getFullYear() === d.getFullYear() && bd.getMonth() === d.getMonth();
      }).length;
      return { label: d.toLocaleDateString('en-IN', { month: 'short' }), value };
    });
  }

  const days = range === '7d' ? 7 : 30;
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (days - 1 - i));
    const key = toDateKey(d);
    return {
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      value: active.filter((b) => b.createdAt && toDateKey(new Date(b.createdAt)) === key).length,
    };
  });
}

function AreaChart({ data }) {
  const W = 640;
  const H = 220;
  const pad = { l: 28, r: 8, t: 16, b: 28 };
  const max = Math.max(3, ...data.map((d) => d.value));
  const x = (i) => pad.l + (i * (W - pad.l - pad.r)) / Math.max(1, data.length - 1);
  const y = (v) => pad.t + (1 - v / max) * (H - pad.t - pad.b);

  const points = data.map((d, i) => `${x(i)},${y(d.value)}`);
  const line = `M${points.join(' L')}`;
  const area = `${line} L${x(data.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`;
  const ticks = [0, Math.ceil(max / 2), max];
  const step = Math.ceil(data.length / 6);
  const [hover, setHover] = useState(null);

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full" role="img" aria-label="Bookings over time">
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6c47ff" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#6c47ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#eceaf6" strokeDasharray="4 5" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#94a3b8">{t}</text>
          </g>
        ))}
        <path d={area} fill="url(#areaFill)" />
        <path d={line} fill="none" stroke="#6c47ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => (
          <g key={i}>
            {i % step === 0 && <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#94a3b8">{d.label}</text>}
            <rect x={x(i) - 10} y={pad.t} width="20" height={H - pad.t - pad.b} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
            {hover === i && <circle cx={x(i)} cy={y(d.value)} r="5" fill="#fff" stroke="#6c47ff" strokeWidth="3" />}
          </g>
        ))}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs font-semibold text-white shadow-lg"
          style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(data[hover].value) / H) * 100 - 16}%` }}
        >
          {data[hover].label}: {data[hover].value} booking{data[hover].value === 1 ? '' : 's'}
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [state, setState] = useState({ loading: true, bookings: [], services: [], wallet: null, availability: [] });
  const [range, setRange] = useState('30d');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Promise.all([listBookings(), listServices(), getPaymentOverview(), getAvailability()])
      .then(([b, s, p, a]) =>
        setState({
          loading: false,
          bookings: b.data.bookings || [],
          services: s.data.services || [],
          wallet: p.data.wallet,
          availability: a.data.availability || [],
        })
      )
      .catch(() => {
        toast.error('Could not load your dashboard');
        setState((s) => ({ ...s, loading: false }));
      });
  }, [toast]);

  const { bookings, services, wallet, availability, loading } = state;
  const today = todayKey();

  const upcoming = useMemo(
    () =>
      bookings
        .filter((b) => b.status === 'confirmed' && b.date >= today)
        .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
        .slice(0, 5),
    [bookings, today]
  );
  const series = useMemo(() => buildSeries(bookings, range), [bookings, range]);
  const rangeTotal = series.reduce((sum, d) => sum + d.value, 0);

  const publicUrl = user?.slug ? `${window.location.origin}/book/${user.slug}` : '';
  const copyLink = async () => {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast.success('Booking link copied');
    setTimeout(() => setCopied(false), 1800);
  };

  const checklist = [
    { label: 'Add a service', done: services.length > 0, to: '/app/services' },
    { label: 'Set weekly availability', done: availability.some((d) => d.slots?.length), to: '/app/availability' },
    { label: 'Brand your page', done: Boolean(user?.businessDescription), to: '/app/profile' },
    { label: 'Add payout details', done: Boolean(user?.payoutDetails?.isComplete), to: '/app/payments' },
    { label: 'Connect Google Calendar', done: Boolean(user?.googleCalendarConnected), to: '/app/profile' },
  ];
  const doneCount = checklist.filter((c) => c.done).length;

  const pending = bookings.filter((b) => b.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-slate-500">{greeting()},</p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{user?.name?.split(' ')[0]} 👋</h1>
        </div>
        {user?.slug && (
          <a href={`/book/${user.slug}`} target="_blank" rel="noreferrer">
            <Button variant="secondary" icon={ExternalLink}>Preview booking page</Button>
          </a>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36" />)}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat icon={CalendarCheck2} label="Total bookings" value={bookings.length} sub={pending ? `${pending} awaiting confirmation` : 'All caught up'} />
          <Stat icon={CalendarClock} tone="blue" label="Upcoming" value={bookings.filter((b) => b.status === 'confirmed' && b.date >= today).length} sub="Confirmed from today" />
          <Stat icon={TrendingUp} tone="green" label="Lifetime earnings" value={formatMoney(wallet?.earned || 0)} sub={`After ${wallet?.platformFeePercent ?? 10}% platform fee`} />
          <Stat icon={Wallet} tone="amber" label="Available to withdraw" value={formatMoney(wallet?.available || 0)} sub={wallet?.pending ? `${formatMoney(wallet.pending)} pending payout` : 'Ready when you are'} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">Bookings received</h2>
              <p className="text-sm text-slate-500">{rangeTotal} in the {RANGES[range].toLowerCase()}</p>
            </div>
            <div className="flex rounded-xl bg-slate-100 p-1">
              {Object.keys(RANGES).map((key) => (
                <button key={key} onClick={() => setRange(key)} className={cn('rounded-lg px-3 py-1.5 text-xs font-bold transition', range === key ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
                  {key.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4"><AreaChart data={series} /></div>
        </Card>

        <Card className="flex flex-col overflow-hidden bg-gradient-to-br from-brand-600 to-brand-800 p-6 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-200">Share your link</p>
          <h2 className="mt-2 text-xl font-extrabold leading-snug">Anyone with this link can book you.</h2>
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-white/12 p-1.5 pl-3.5 backdrop-blur">
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{publicUrl.replace(/^https?:\/\//, '')}</span>
            <button onClick={copyLink} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-brand-700 transition hover:scale-105" aria-label="Copy link">
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
          <div className="mt-auto flex gap-2 pt-5">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Book a session with me: ${publicUrl}`)}`}
              target="_blank"
              rel="noreferrer"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/15 py-2.5 text-[13px] font-bold transition hover:bg-white/25"
            >
              <img src={art.whatsapp} alt="" className="h-5 w-5 object-contain" /> WhatsApp
            </a>
            <a
              href={`mailto:?subject=${encodeURIComponent('Book a session')}&body=${encodeURIComponent(publicUrl)}`}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/15 py-2.5 text-[13px] font-bold transition hover:bg-white/25"
            >
              <Mail size={16} /> Email
            </a>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-extrabold">Upcoming appointments</h2>
            <Link to="/app/bookings" className="flex items-center gap-1 text-sm font-bold text-brand-700 hover:underline">View all <ArrowRight size={15} /></Link>
          </div>
          {loading ? (
            <Skeleton className="h-40" />
          ) : upcoming.length === 0 ? (
            <EmptyState image={art.P7} title="No upcoming appointments" text="Share your booking link and your next appointment will show up here." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcoming.map((b) => (
                <li key={b._id} className="flex items-center gap-4 py-3.5">
                  <img src={avatarFor(b.customerAvatar)} alt="" className="h-11 w-11 rounded-full object-cover ring-2 ring-white" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{b.customerName}</p>
                    <p className="truncate text-xs text-slate-500">{b.serviceId?.name || 'Service'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{formatDate(b.date)}</p>
                    <p className="text-xs text-slate-500">{formatTime(b.startTime)}</p>
                  </div>
                  {b.paymentStatus === 'paid' && <Badge tone="green">Paid</Badge>}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold">Setup progress</h2>
            <span className="text-sm font-bold text-brand-700">{doneCount}/{checklist.length}</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-fuchsia-500 transition-all" style={{ width: `${(doneCount / checklist.length) * 100}%` }} />
          </div>
          <ul className="mt-5 space-y-1.5">
            {checklist.map((item) => (
              <li key={item.label}>
                <Link to={item.to} className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50">
                  <span className={cn('grid h-6 w-6 place-items-center rounded-full border-2', item.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300')}>
                    {item.done && <Check size={13} strokeWidth={3} />}
                  </span>
                  <span className={cn('flex-1 text-sm font-semibold', item.done ? 'text-slate-400 line-through' : 'text-slate-700')}>{item.label}</span>
                  {!item.done && <ArrowUpRight size={15} className="text-slate-300 transition group-hover:text-brand-600" />}
                </Link>
              </li>
            ))}
          </ul>
          {!wallet?.earned && <p className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500"><Banknote size={15} className="mt-0.5 shrink-0 text-brand-600" /> Paid bookings require Stripe to be configured by the platform owner.</p>}
        </Card>
      </div>
    </div>
  );
}
