import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarClock,
  Check,
  Globe,
  Link2,
  Mail,
  Menu,
  Palette,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import Logo from '../components/Logo';
import { Button } from '../components/ui';
import { art, THEMES } from '../lib/assets';
import { cn } from '../lib/format';

const FEATURES = [
  { icon: Link2, title: 'One shareable link', text: 'Every business gets a clean booking page at /book/your-name. Drop it in your bio, WhatsApp or email signature.' },
  { icon: CalendarClock, title: 'Smart availability', text: 'Set weekly hours once. Slots are generated from your service length and double-bookings are impossible.' },
  { icon: Banknote, title: 'Get paid upfront', text: 'Take card payments with Stripe Checkout. Money lands in your in-app wallet, ready to withdraw.' },
  { icon: Globe, title: 'Google Calendar sync', text: 'Confirmed bookings appear on your calendar and customers get an add-to-calendar link instantly.' },
  { icon: ShieldCheck, title: 'Verified customers', text: 'Email OTP verification keeps fake and spam bookings out before they ever reach you.' },
  { icon: Palette, title: 'Your brand, not ours', text: 'Pick a theme and accent colour so your booking page feels like an extension of your business.' },
];

const STEPS = [
  { img: art.P6, title: 'Add your services', text: 'Name them, set a duration and a price (or keep them free). Choose an icon customers will recognise.' },
  { img: art.P2, title: 'Set your hours', text: 'Mark the days and time windows you work. BookMe handles the slot maths and blocks overlaps.' },
  { img: art.P3, title: 'Share and get paid', text: 'Send your link. Customers pick a time, verify by email, pay, and it lands on your calendar.' },
];

const FAQ = [
  ['Is BookMe really free?', 'Yes. Creating an account, services, availability and unlimited free bookings cost nothing. We only take a 10% platform fee on bookings that are paid through Stripe.'],
  ['How do I get my money?', 'Paid bookings credit your wallet after the platform fee. Add UPI or bank details, request a withdrawal, and an admin processes it.'],
  ['Can customers reschedule or cancel?', 'Customers get an email with a calendar link. You can confirm, reschedule or cancel any booking from your dashboard and they are notified automatically.'],
  ['Do I need Google Calendar?', 'No. It is optional. Without it, customers still receive an add-to-calendar link for their booking.'],
];

function HeroMock() {
  const slots = ['09:00', '09:30', '10:00', '11:30', '12:00', '14:30'];
  return (
    <div className="relative mx-auto w-full max-w-[520px]">
      <div className="absolute -inset-6 -z-10 rounded-[3rem] bg-gradient-to-br from-brand-200/70 via-fuchsia-200/50 to-sky-200/60 blur-3xl" />
      <img src={art.P1} alt="" className="absolute -right-6 -top-14 z-20 hidden h-40 w-40 animate-float object-contain sm:block" />

      <div className="relative rounded-[2rem] border border-white bg-white/90 p-5 shadow-pop backdrop-blur sm:p-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 text-lg font-extrabold text-white">S</span>
          <div>
            <p className="text-sm font-extrabold">Serenity Wellness</p>
            <p className="text-xs text-slate-500">Book online · Asia/Kolkata</p>
          </div>
          <span className="ml-auto rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">Live</span>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-brand-50 p-3">
          <img src={art.P2} alt="" className="h-12 w-12 object-contain" />
          <div className="flex-1">
            <p className="text-sm font-bold">Therapy session</p>
            <p className="text-xs text-slate-500">60 min · Video call</p>
          </div>
          <p className="text-sm font-extrabold text-brand-700">₹1,500</p>
        </div>

        <p className="mb-2 mt-5 text-xs font-bold uppercase tracking-wider text-slate-400">Thursday, 12 December</p>
        <div className="grid grid-cols-3 gap-2">
          {slots.map((slot, i) => (
            <span
              key={slot}
              className={cn(
                'rounded-xl border py-2.5 text-center text-[13px] font-semibold',
                i === 2 ? 'border-brand-600 bg-brand-600 text-white shadow-lg shadow-brand-600/30' : 'border-slate-200 text-slate-600'
              )}
            >
              {slot}
            </span>
          ))}
        </div>
        <div className="mt-5 flex h-11 items-center justify-center gap-2 rounded-xl bg-ink text-sm font-bold text-white">
          Confirm booking <ArrowRight size={16} />
        </div>
      </div>

      <div className="absolute -left-4 bottom-10 z-20 hidden animate-float items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xl sm:flex [animation-delay:1.2s]">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-600"><BadgeCheck size={18} /></span>
        <div>
          <p className="text-xs font-bold">New booking</p>
          <p className="text-[11px] text-slate-500">Priya · 10:00 AM</p>
        </div>
      </div>
      <div className="absolute -right-3 bottom-[-18px] z-20 hidden animate-float items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xl sm:flex [animation-delay:2.4s]">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600"><Banknote size={18} /></span>
        <div>
          <p className="text-xs font-bold">+ ₹1,350 earned</p>
          <p className="text-[11px] text-slate-500">After 10% fee</p>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    ['Features', '#features'],
    ['How it works', '#how'],
    ['Pricing', '#pricing'],
    ['FAQ', '#faq'],
  ];

  return (
    <div className="overflow-x-clip bg-white">
      {/* NAV */}
      <header className={cn('fixed inset-x-0 top-0 z-50 transition', scrolled ? 'border-b border-slate-200/70 bg-white/85 backdrop-blur-lg' : 'bg-transparent')}>
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-8 md:flex">
            {links.map(([label, href]) => (
              <a key={href} href={href} className="text-sm font-semibold text-slate-600 transition hover:text-ink">{label}</a>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            <Link to="/login" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">Log in</Link>
            <Link to="/register"><Button size="sm">Get started free</Button></Link>
          </div>
          <button className="rounded-xl p-2 md:hidden" onClick={() => setMenu((v) => !v)} aria-label="Toggle menu">
            {menu ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {menu && (
          <div className="animate-fade-up border-t border-slate-100 bg-white px-5 pb-5 pt-2 md:hidden">
            {links.map(([label, href]) => (
              <a key={href} href={href} onClick={() => setMenu(false)} className="block py-3 text-sm font-semibold text-slate-700">{label}</a>
            ))}
            <div className="mt-2 flex gap-2">
              <Link to="/login" className="flex-1"><Button variant="secondary" className="w-full">Log in</Button></Link>
              <Link to="/register" className="flex-1"><Button className="w-full">Sign up</Button></Link>
            </div>
          </div>
        )}
      </header>

      {/* HERO */}
      <section className="relative px-5 pb-24 pt-32 lg:px-8 lg:pb-32 lg:pt-40">
        <div className="bg-grid absolute inset-x-0 top-0 -z-10 h-[640px]" />
        <div className="mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-[1.05fr_1fr]">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-xs font-bold text-brand-700">
              <Sparkles size={14} /> Free to start · No credit card
            </span>
            <h1 className="mt-6 text-[2.6rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-[4.25rem]">
              Turn your link into a <span className="text-gradient">booking machine.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              BookMe gives coaches, clinics, tutors and studios a beautiful booking page with real-time availability,
              verified customers, Stripe payments and Google Calendar sync. Set up in two minutes.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/register"><Button size="lg" className="w-full sm:w-auto">Create your booking page <ArrowRight size={18} /></Button></Link>
              <a href="#how"><Button size="lg" variant="secondary" className="w-full sm:w-auto">See how it works</Button></a>
            </div>
            <ul className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-sm font-semibold text-slate-600">
              {['No double bookings', 'Email-verified customers', 'Payouts to UPI / bank'].map((t) => (
                <li key={t} className="flex items-center gap-2"><Check size={16} className="text-emerald-500" />{t}</li>
              ))}
            </ul>
          </div>
          <HeroMock />
        </div>
      </section>

      {/* STATS */}
      <section className="border-y border-slate-100 bg-slate-50/60 px-5 py-10 lg:px-8">
        <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-8 text-center md:grid-cols-4">
          {[
            ['2 min', 'Average setup'],
            ['0', 'Double bookings'],
            ['10%', 'Fee on paid bookings only'],
            ['24/7', 'Customers book anytime'],
          ].map(([value, label]) => (
            <div key={label}>
              <dt className="text-3xl font-extrabold tracking-tight text-brand-700">{value}</dt>
              <dd className="mt-1 text-sm font-medium text-slate-500">{label}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* FEATURES */}
      <section id="features" className="scroll-mt-20 px-5 py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Features</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">Everything a booking business needs</h2>
            <p className="mt-4 text-lg text-slate-600">Stop trading messages to find a time. Let customers book, pay and show up.</p>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="group rounded-3xl border border-slate-200/80 bg-white p-7 transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-pop">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white"><Icon size={22} /></span>
                <h3 className="mt-5 text-lg font-extrabold">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW */}
      <section id="how" className="scroll-mt-20 bg-gradient-to-b from-brand-50/70 to-white px-5 py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">How it works</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">From sign-up to first booking in minutes</h2>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <div key={step.title} className="relative overflow-hidden rounded-3xl border border-white bg-white p-7 shadow-card">
                <span className="absolute right-6 top-5 text-6xl font-extrabold text-brand-100">{i + 1}</span>
                <img src={step.img} alt="" className="h-44 w-full object-contain" />
                <h3 className="mt-4 text-xl font-extrabold">{step.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* THEMES */}
      <section className="px-5 py-24 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Branding</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">A booking page that looks like yours</h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-600">
              Choose from five curated themes, set your own accent colour, and add a short story about your business.
              Customers see a polished, branded page, not a generic form.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              {Object.values(THEMES).map((t) => (
                <span key={t.id} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pl-2 pr-4 text-sm font-semibold shadow-sm">
                  <span className="h-5 w-5 rounded-full" style={{ background: `linear-gradient(135deg, ${t.from}, ${t.accent})` }} />{t.label}
                </span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {['indigo', 'emerald', 'rose', 'amber'].map((id, i) => {
              const t = THEMES[id];
              return (
                <div key={id} className={cn('overflow-hidden rounded-3xl p-5 text-white shadow-card', i % 2 ? 'mt-8' : '')} style={{ background: `linear-gradient(150deg, ${t.from}, ${t.to})` }}>
                  <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">Book online</p>
                  <p className="mt-1 text-lg font-extrabold">Your business</p>
                  <img src={t.banner} alt="" className="-mx-5 mt-2 h-24 w-[calc(100%+2.5rem)] object-cover opacity-60 mix-blend-lighten" />
                  <div className="mt-3 rounded-xl py-2 text-center text-xs font-bold" style={{ background: t.accent }}>Book now</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="scroll-mt-20 px-5 pb-24 lg:px-8">
        <div className="mx-auto max-w-4xl overflow-hidden rounded-[2.5rem] bg-ink p-8 text-white sm:p-14">
          <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-300">Pricing</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Simple. You only pay when you earn.</h2>
              <p className="mt-4 text-slate-300">No subscription. No setup fee. We take 10% of paid bookings, and nothing on free ones.</p>
              <Link to="/register" className="mt-7 inline-block"><Button size="lg">Start for free <ArrowRight size={18} /></Button></Link>
            </div>
            <ul className="space-y-3.5">
              {['Unlimited services & bookings', 'Custom branded booking page', 'Stripe payments & wallet', 'Google Calendar sync', 'Email notifications & OTP'].map((t) => (
                <li key={t} className="flex items-center gap-3 text-[15px] font-medium">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-600"><Check size={14} /></span>{t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 px-5 pb-24 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center text-3xl font-extrabold tracking-tight sm:text-4xl">Questions, answered</h2>
          <div className="mt-10 divide-y divide-slate-200 rounded-3xl border border-slate-200 bg-white">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-bold">
                  {q}
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA + FOOTER */}
      <footer className="border-t border-slate-200 bg-slate-50 px-5 py-14 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-10 md:flex-row">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-slate-500">Scheduling and payments for independent professionals and small businesses.</p>
          </div>
          <div className="grid grid-cols-2 gap-12 text-sm">
            <div className="space-y-3">
              <p className="font-bold">Product</p>
              <a href="#features" className="block text-slate-500 hover:text-ink">Features</a>
              <a href="#pricing" className="block text-slate-500 hover:text-ink">Pricing</a>
              <Link to="/register" className="block text-slate-500 hover:text-ink">Sign up</Link>
            </div>
            <div className="space-y-3">
              <p className="font-bold">Legal</p>
              <Link to="/privacy" className="block text-slate-500 hover:text-ink">Privacy</Link>
              <Link to="/terms" className="block text-slate-500 hover:text-ink">Terms</Link>
              <Link to="/admin/login" className="block text-slate-500 hover:text-ink">Admin</Link>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-12 flex max-w-7xl items-center justify-between border-t border-slate-200 pt-6 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} BookMe. All rights reserved.</p>
          <p className="flex items-center gap-1.5"><Mail size={13} /> Built with React, Node & MongoDB</p>
        </div>
      </footer>
    </div>
  );
}

