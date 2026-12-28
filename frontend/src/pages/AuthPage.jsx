import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BadgeCheck, Briefcase, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import Logo from '../components/Logo';
import { Button, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { requestRegistrationOtp } from '../api/auth';
import { errorMessage } from '../api/client';
import { art } from '../lib/assets';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ name: '', businessName: '', email: '', password: '', emailOtp: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otpSentTo, setOtpSentTo] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [devCode, setDevCode] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const normalizedEmail = form.email.trim().toLowerCase();
  const otpSent = Boolean(otpSentTo) && otpSentTo === normalizedEmail;

  const sendOtp = async () => {
    setOtpLoading(true);
    try {
      const { data } = await requestRegistrationOtp(normalizedEmail);
      setOtpSentTo(normalizedEmail);
      setCooldown(30);
      setDevCode(data.devCode || '');
      toast.success('Verification code sent to your email');
    } catch (error) {
      toast.error(errorMessage(error, 'Could not send the code'));
    } finally {
      setOtpLoading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isRegister) {
        await register({ ...form, email: normalizedEmail, emailOtp: form.emailOtp.trim() });
        toast.success('Welcome to BookMe! Your booking page is ready.');
      } else {
        await login({ email: normalizedEmail, password: form.password });
      }
      navigate(location.state?.from || '/app', { replace: true });
    } catch (error) {
      toast.error(errorMessage(error, isRegister ? 'Could not create account' : 'Could not log in'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      {/* Form side */}
      <div className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <Logo />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-extrabold tracking-tight">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-2 text-slate-500">
            {isRegister ? 'Launch your booking page in about two minutes.' : 'Log in to manage your bookings and earnings.'}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {isRegister && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Your name" name="name" icon={User} value={form.name} onChange={set} placeholder="Aarav Sharma" required />
                <Input label="Business name" name="businessName" icon={Briefcase} value={form.businessName} onChange={set} placeholder="Serenity Studio" />
              </div>
            )}

            <Input label="Email" type="email" name="email" icon={Mail} value={form.email} onChange={set} placeholder="you@example.com" required autoComplete="email" />

            {isRegister && (
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">Email verification code</label>
                <div className="flex gap-2">
                  <input
                    name="emailOtp"
                    inputMode="numeric"
                    maxLength={6}
                    value={form.emailOtp}
                    onChange={(e) => setForm((f) => ({ ...f, emailOtp: e.target.value.replace(/\D/g, '') }))}
                    placeholder="6-digit code"
                    className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 text-sm tracking-[0.3em] placeholder:tracking-normal focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                    required
                  />
                  <Button type="button" variant="secondary" loading={otpLoading} disabled={!normalizedEmail || cooldown > 0} onClick={sendOtp}>
                    {cooldown > 0 ? `Resend ${cooldown}s` : otpSent ? 'Resend' : 'Send code'}
                  </Button>
                </div>
                {devCode && (
                  <p className="mt-2 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
                    <BadgeCheck size={14} /> Demo mode (email not configured). Your code is <span className="font-mono text-sm">{devCode}</span>
                  </p>
                )}
              </div>
            )}

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                icon={Lock}
                value={form.password}
                onChange={set}
                placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
                minLength={isRegister ? 8 : undefined}
                required
                autoComplete={isRegister ? 'new-password' : 'current-password'}
              />
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label="Toggle password visibility" className="absolute right-3.5 top-[38px] text-slate-400 hover:text-slate-700">
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            <Button type="submit" size="lg" loading={loading} className="w-full" disabled={isRegister && !otpSent}>
              {isRegister ? 'Create account' : 'Log in'}
            </Button>
            {isRegister && !otpSent && <p className="text-center text-xs text-slate-500">Send and enter the email code to enable sign up.</p>}
          </form>

          <p className="mt-7 text-center text-sm text-slate-500">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <Link to={isRegister ? '/login' : '/register'} className="font-bold text-brand-700 hover:underline">
              {isRegister ? 'Log in' : 'Sign up free'}
            </Link>
          </p>
        </div>
        <p className="text-center text-xs text-slate-400">
          By continuing you agree to our <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy Policy</Link>.
        </p>
      </div>

      {/* Art side */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-700 via-brand-800 to-brand-900 p-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-400/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold backdrop-blur"><ShieldCheck size={14} /> Verified customers · Secure payments</span>
          <h2 className="mt-6 max-w-md text-4xl font-extrabold leading-tight tracking-tight">Spend time with clients, not on scheduling.</h2>
        </div>
        <img src={art.P7} alt="" className="relative mx-auto h-80 w-80 animate-float object-contain drop-shadow-2xl" />
        <figure className="relative rounded-3xl bg-white/10 p-6 backdrop-blur">
          <blockquote className="text-[15px] leading-relaxed text-white/90">
            “I shared one link on Instagram and woke up to five paid bookings. No back-and-forth, no missed payments.”
          </blockquote>
          <figcaption className="mt-3 text-sm font-bold text-brand-200">Nisha R. · Yoga instructor</figcaption>
        </figure>
      </div>
    </div>
  );
}
