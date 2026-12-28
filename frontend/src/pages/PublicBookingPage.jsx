import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BadgeCheck, CalendarCheck2, CalendarPlus, ChevronLeft, ChevronRight, Clock, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { Button, Spinner } from '../components/ui';
import { createPublicBooking, getPublicBusiness, getPublicSlots, requestPublicBookingOtp, verifyPublicBookingOtp } from '../api/public';
import { errorMessage } from '../api/client';
import { AVATARS, avatarFor, iconFor, themeFor } from '../lib/assets';
import { cn, formatDateLong, formatPrice, formatTime, toDateKey, todayKey } from '../lib/format';

function MonthCalendar({ value, onChange, accent }) {
  const selected = new Date(`${value}T00:00:00`);
  const [cursor, setCursor] = useState(new Date(selected.getFullYear(), selected.getMonth(), 1));
  const today = todayKey();
  const first = cursor.getDay();
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const monthStart = toDateKey(new Date(cursor.getFullYear(), cursor.getMonth(), 1));
  const canGoBack = monthStart > today.slice(0, 8) + '01';

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-base font-extrabold">{cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
        <div className="flex gap-1">
          <button type="button" disabled={!canGoBack} onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} aria-label="Previous month" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronLeft size={18} /></button>
          <button type="button" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} aria-label="Next month" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase text-slate-400">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="py-1">{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (!day) return <span key={i} />;
          const key = toDateKey(new Date(cursor.getFullYear(), cursor.getMonth(), day));
          const past = key < today;
          const active = key === value;
          return (
            <button
              type="button"
              key={i}
              disabled={past}
              onClick={() => onChange(key)}
              className={cn('aspect-square rounded-xl text-sm font-semibold transition', past && 'cursor-not-allowed text-slate-300', !past && !active && 'text-slate-700 hover:bg-slate-100', key === today && !active && 'ring-1 ring-inset ring-slate-300', active && 'text-white shadow-lg')}
              style={active ? { background: accent } : undefined}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function PublicBookingPage() {
  const { slug } = useParams();
  const [business, setBusiness] = useState(null);
  const [services, setServices] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [date, setDate] = useState(todayKey());
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [form, setForm] = useState({ customerName: '', customerEmail: '', customerAvatar: 'A1.png', emailOtp: '', notes: '' });
  const [otpSentTo, setOtpSentTo] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [devCode, setDevCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ text: '', tone: 'info' });
  const [confirmed, setConfirmed] = useState(null);

  const theme = themeFor(business?.brandTheme);
  const accent = business?.brandAccent || theme.accent;
  const service = useMemo(() => services.find((s) => s._id === serviceId), [services, serviceId]);
  const email = form.customerEmail.trim().toLowerCase();
  const otpSent = Boolean(otpSentTo) && otpSentTo === email;

  useEffect(() => {
    getPublicBusiness(slug)
      .then(({ data }) => {
        setBusiness(data.business);
        setServices(data.services || []);
        setServiceId(data.services?.[0]?._id || '');
        document.title = `Book ${data.business.businessName || data.business.name} · BookMe`;
      })
      .catch((e) => setLoadError(errorMessage(e, 'This booking page does not exist')));
  }, [slug]);

  useEffect(() => {
    if (!serviceId || !date) return undefined;
    let cancelled = false;
    setSlotsLoading(true);
    setSelectedSlot(null);
    getPublicSlots(slug, { serviceId, date })
      .then(({ data }) => !cancelled && setSlots(data.slots || []))
      .catch(() => !cancelled && setSlots([]))
      .finally(() => !cancelled && setSlotsLoading(false));
    return () => { cancelled = true; };
  }, [slug, serviceId, date]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const notify = (text, tone = 'info') => setMessage({ text, tone });

  const onEmailChange = (e) => {
    setForm((f) => ({ ...f, customerEmail: e.target.value, emailOtp: '' }));
    setOtpVerified(false);
    setOtpSentTo('');
    setDevCode('');
  };

  const onOtpChange = async (e) => {
    const code = e.target.value.replace(/\D/g, '').slice(0, 6);
    setForm((f) => ({ ...f, emailOtp: code }));
    setOtpVerified(false);
    if (code.length === 6 && email) {
      try {
        await verifyPublicBookingOtp(slug, { customerEmail: email, emailOtp: code });
        setOtpVerified(true);
        notify('Email verified', 'success');
      } catch (err) {
        notify(errorMessage(err, 'Invalid code'), 'error');
      }
    }
  };

  const sendOtp = async () => {
    setOtpLoading(true);
    try {
      const { data } = await requestPublicBookingOtp(slug, email);
      setOtpSentTo(email);
      setCooldown(30);
      setDevCode(data.devCode || '');
      notify('Verification code sent to your email', 'success');
    } catch (err) {
      notify(errorMessage(err, 'Could not send code'), 'error');
    } finally {
      setOtpLoading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!selectedSlot) return notify('Please choose a time slot', 'error');
    if (!otpVerified) return notify('Please verify your email first', 'error');
    setSubmitting(true);
    try {
      const { data } = await createPublicBooking(slug, {
        serviceId,
        date,
        customerName: form.customerName.trim(),
        customerEmail: email,
        customerAvatar: form.customerAvatar,
        emailOtp: form.emailOtp,
        notes: form.notes,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
      });
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      setConfirmed({ ...data, service, date, slot: selectedSlot });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      notify(errorMessage(err, 'Could not create booking'), 'error');
      setOtpVerified(false);
      setForm((f) => ({ ...f, emailOtp: '' }));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <div className="grid min-h-screen place-items-center bg-canvas px-6 text-center">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-brand-600">Oops</p>
          <h1 className="mt-2 text-3xl font-extrabold">{loadError}</h1>
          <p className="mt-2 text-slate-500">Double-check the link you were given.</p>
        </div>
      </div>
    );
  }
  if (!business) return <div className="grid min-h-screen place-items-center bg-canvas"><Spinner className="h-8 w-8" /></div>;

  const name = business.businessName || business.name;

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[minmax(340px,0.8fr)_1.6fr]">
      {/* Brand panel */}
      <aside className="relative overflow-hidden px-6 py-10 text-white sm:px-10 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:py-12" style={{ background: `linear-gradient(160deg, ${theme.from}, ${theme.to})` }}>
        <img src={theme.banner} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-lighten" style={{ maskImage: 'linear-gradient(to bottom right, transparent 10%, black 80%)', WebkitMaskImage: 'linear-gradient(to bottom right, transparent 10%, black 80%)' }} />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl text-xl font-extrabold shadow-lg" style={{ background: accent }}>{name[0].toUpperCase()}</span>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">Book online</p>
          </div>
          <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{name}</h1>
          {business.businessDescription && <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{business.businessDescription}</p>}

          <p className="mb-3 mt-9 text-xs font-bold uppercase tracking-[0.14em] text-white/60">Choose a service</p>
          <div className="space-y-2.5">
            {services.length === 0 && <p className="rounded-2xl bg-white/10 p-4 text-sm">This business has no services available right now.</p>}
            {services.map((s) => {
              const active = s._id === serviceId;
              return (
                <button key={s._id} type="button" onClick={() => { setServiceId(s._id); setConfirmed(null); }} className={cn('flex w-full items-center gap-3.5 rounded-2xl border p-3 text-left transition', active ? 'border-white/60 bg-white/20 shadow-lg' : 'border-white/10 bg-white/5 hover:bg-white/10')}>
                  <img src={iconFor(s.icon)} alt="" className="h-12 w-12 rounded-xl object-cover" style={active ? { boxShadow: `0 0 0 2px ${accent}` } : undefined} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{s.name}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/65"><Clock size={12} />{s.duration} min</p>
                  </div>
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">{formatPrice(s.price)}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-9 flex items-center gap-2 text-xs text-white/50"><ShieldCheck size={14} /> Secure booking · Powered by BookMe</p>
        </div>
      </aside>

      {/* Booking flow */}
      <main className="px-5 py-8 sm:px-10 lg:overflow-y-auto lg:py-12">
        {confirmed ? (
          <div className="mx-auto mt-6 max-w-lg animate-fade-up rounded-[2rem] border border-slate-200 bg-white p-8 text-center shadow-card sm:p-10">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600"><BadgeCheck size={34} /></span>
            <h2 className="mt-5 text-2xl font-extrabold tracking-tight">You&apos;re booked!</h2>
            <p className="mt-2 text-slate-500">A confirmation was sent to <b className="text-slate-700">{email}</b>.</p>
            <dl className="mt-7 divide-y divide-slate-100 rounded-2xl bg-slate-50 px-5 text-left text-sm">
              {[['Service', confirmed.service?.name], ['Date', formatDateLong(confirmed.date)], ['Time', `${formatTime(confirmed.slot.startTime)} – ${formatTime(confirmed.slot.endTime)}`], ['With', name]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-bold">{v}</dd></div>
              ))}
            </dl>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              {confirmed.customerCalendarUrl && (
                <a href={confirmed.customerCalendarUrl} target="_blank" rel="noreferrer"><Button icon={CalendarPlus} style={{ background: accent }} className="w-full">Add to Google Calendar</Button></a>
              )}
              <Button variant="secondary" onClick={() => { setConfirmed(null); setForm((f) => ({ ...f, emailOtp: '', notes: '' })); setOtpVerified(false); setOtpSentTo(''); setSelectedSlot(null); }}>Book another</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="mx-auto max-w-3xl space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em]" style={{ color: accent }}>{service?.name || 'Select a service'}</p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Pick a date & time</h2>
            </div>

            <div className="grid gap-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-card md:grid-cols-[1fr_1fr]">
              <MonthCalendar value={date} onChange={setDate} accent={accent} />
              <div>
                <p className="mb-3 text-base font-extrabold">{formatDateLong(date).split(',')[0]}, <span className="text-slate-500">{new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></p>
                {slotsLoading ? (
                  <div className="grid place-items-center py-14"><Spinner /></div>
                ) : slots.length === 0 ? (
                  <div className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500"><CalendarCheck2 className="mx-auto mb-2 text-slate-300" />No times available on this day. Try another date.</div>
                ) : (
                  <div className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto pr-1">
                    {slots.map((slot) => {
                      const active = selectedSlot?.startTime === slot.startTime;
                      return (
                        <button type="button" key={slot.startTime} onClick={() => setSelectedSlot(slot)} className={cn('rounded-xl border py-2.5 text-sm font-semibold transition', active ? 'text-white shadow-lg' : 'border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50')} style={active ? { background: accent, borderColor: accent } : undefined}>
                          {formatTime(slot.startTime)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-5 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-card">
              <h3 className="text-lg font-extrabold">Your details</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-semibold text-slate-700">Full name</span>
                  <span className="relative block"><User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Your name" className="h-11 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm focus:outline-none focus:ring-4 focus:ring-slate-100" style={{ '--tw-ring-color': accent }} />
                  </span>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-semibold text-slate-700">Email</span>
                  <span className="relative block"><Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input required type="email" value={form.customerEmail} onChange={onEmailChange} placeholder="you@example.com" className="h-11 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm focus:outline-none focus:ring-4 focus:ring-slate-100" />
                  </span>
                </label>
              </div>

              <div>
                <span className="mb-1.5 block text-[13px] font-semibold text-slate-700">Verify your email</span>
                <div className="flex gap-2">
                  <span className="relative block flex-1"><Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input inputMode="numeric" value={form.emailOtp} onChange={onOtpChange} disabled={!otpSent} placeholder={otpSent ? 'Enter 6-digit code' : 'Send a code first'} className="h-11 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm tracking-widest placeholder:tracking-normal disabled:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-100" />
                  </span>
                  {otpVerified ? (
                    <span className="flex h-11 items-center gap-1.5 rounded-xl bg-emerald-50 px-4 text-sm font-bold text-emerald-700"><BadgeCheck size={16} /> Verified</span>
                  ) : (
                    <Button type="button" variant="secondary" loading={otpLoading} disabled={!email || cooldown > 0} onClick={sendOtp}>{cooldown > 0 ? `${cooldown}s` : otpSent ? 'Resend' : 'Send code'}</Button>
                  )}
                </div>
                {devCode && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">Demo mode: your code is <span className="font-mono text-sm">{devCode}</span></p>}
              </div>

              <div>
                <span className="mb-2 block text-[13px] font-semibold text-slate-700">Pick an avatar</span>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(AVATARS).slice(0, 10).map((key) => (
                    <button type="button" key={key} onClick={() => setForm({ ...form, customerAvatar: key })} aria-label={`Avatar ${key}`} className={cn('h-11 w-11 overflow-hidden rounded-full ring-offset-2 transition', form.customerAvatar === key ? 'ring-2' : 'opacity-60 hover:opacity-100')} style={form.customerAvatar === key ? { '--tw-ring-color': accent } : undefined}>
                      <img src={avatarFor(key)} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-slate-700">Notes <span className="font-normal text-slate-400">(optional)</span></span>
                <textarea rows={3} maxLength={500} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Anything we should know beforehand?" className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-3 text-sm focus:outline-none focus:ring-4 focus:ring-slate-100" />
              </label>
            </div>

            {message.text && (
              <p role="status" className={cn('rounded-xl px-4 py-3 text-sm font-semibold', message.tone === 'error' ? 'bg-rose-50 text-rose-700' : message.tone === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700')}>{message.text}</p>
            )}

            <div className="flex flex-col gap-4 rounded-[2rem] bg-ink p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="text-sm">
                {selectedSlot ? (
                  <>
                    <p className="font-extrabold">{service?.name} · {formatPrice(service?.price)}</p>
                    <p className="text-white/60">{formatDateLong(date)}, {formatTime(selectedSlot.startTime)}</p>
                  </>
                ) : <p className="text-white/60">Select a time to continue</p>}
              </div>
              <Button type="submit" size="lg" loading={submitting} disabled={!service} style={{ background: accent }} >
                {service?.price > 0 ? `Pay ${formatPrice(service.price)} & book` : 'Confirm booking'}
              </Button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
