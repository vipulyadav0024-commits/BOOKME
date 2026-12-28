import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Copy, CreditCard, ExternalLink, Link2, Unplug } from 'lucide-react';
import { Badge, Button, Card, Input, PageHeader, Select, Textarea } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { disconnectGoogle, getGoogleConnectUrl, updateProfile } from '../api/auth';
import { errorMessage } from '../api/client';
import { art, THEMES, themeFor } from '../lib/assets';
import { cn } from '../lib/format';

const FALLBACK_ZONES = ['Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Australia/Sydney', 'UTC'];

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState({
    businessName: user?.businessName || '',
    businessDescription: user?.businessDescription || '',
    timezone: user?.timezone || 'Asia/Kolkata',
    brandTheme: user?.brandTheme || 'indigo',
    brandAccent: user?.brandAccent || '#6C47FF',
  });
  const [saving, setSaving] = useState(false);
  const [calendarBusy, setCalendarBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const zones = useMemo(() => {
    try { return Intl.supportedValuesOf('timeZone'); } catch { return FALLBACK_ZONES; }
  }, []);

  useEffect(() => {
    const status = params.get('calendar');
    if (!status) return;
    if (status === 'connected') toast.success('Google Calendar connected');
    else toast.error('Google Calendar connection failed. Please try again.');
    setParams({}, { replace: true });
  }, [params, setParams, toast]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const theme = themeFor(form.brandTheme);
  const publicUrl = user?.slug ? `${window.location.origin}/book/${user.slug}` : '';

  const chooseTheme = (id) => setForm((f) => ({ ...f, brandTheme: id, brandAccent: THEMES[id].accent }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await updateProfile(form);
      setUser(data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not update profile'));
    } finally {
      setSaving(false);
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast.success('Link copied');
    setTimeout(() => setCopied(false), 1800);
  };

  const connectCalendar = async () => {
    setCalendarBusy(true);
    try {
      const { data } = await getGoogleConnectUrl();
      window.location.href = data.url;
    } catch (err) {
      toast.error(errorMessage(err, 'Could not start Google connection'));
      setCalendarBusy(false);
    }
  };

  const disconnectCalendar = async () => {
    setCalendarBusy(true);
    try {
      const { data } = await disconnectGoogle();
      setUser(data.user);
      toast.success('Google Calendar disconnected');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not disconnect'));
    } finally {
      setCalendarBusy(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Brand & profile" title="Shape your booking experience" text="Personalise your public page, connect your tools and share your link with confidence." image={art.P2} />

      <Card className="mb-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Link2 size={22} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Public booking link</p>
          <p className="truncate font-bold">{publicUrl}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={copied ? Check : Copy} onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
          <a href={publicUrl} target="_blank" rel="noreferrer"><Button icon={ExternalLink}>Open</Button></a>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <form onSubmit={save} className="space-y-6">
          <Card className="space-y-4 p-6">
            <h2 className="text-lg font-extrabold">Business details</h2>
            <Input label="Business name" value={form.businessName} onChange={set('businessName')} required hint="Your link updates automatically to match this name." />
            <Textarea label="About your business" rows={4} value={form.businessDescription} onChange={set('businessDescription')} placeholder="Tell customers what you do and who you help." maxLength={400} />
            <Select label="Timezone" value={form.timezone} onChange={set('timezone')}>
              {zones.map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}
            </Select>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-extrabold">Brand theme</h2>
            <div className="mt-4 grid grid-cols-5 gap-3">
              {Object.values(THEMES).map((t) => (
                <button type="button" key={t.id} onClick={() => chooseTheme(t.id)} className={cn('group rounded-2xl p-1.5 transition', form.brandTheme === t.id ? 'bg-brand-50 ring-2 ring-brand-600' : 'hover:bg-slate-50')}>
                  <span className="block aspect-[4/3] rounded-xl" style={{ background: `linear-gradient(140deg, ${t.from}, ${t.to})` }} />
                  <span className="mt-1.5 block text-center text-xs font-bold text-slate-600">{t.label}</span>
                </button>
              ))}
            </div>
            <div className="mt-5 flex items-center gap-4">
              <label className="relative h-11 w-11 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-slate-200" style={{ background: form.brandAccent }}>
                <input type="color" value={form.brandAccent} onChange={set('brandAccent')} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Accent colour" />
              </label>
              <div>
                <p className="text-sm font-bold">Accent colour</p>
                <p className="font-mono text-xs uppercase text-slate-500">{form.brandAccent}</p>
              </div>
            </div>
          </Card>

          <Button type="submit" size="lg" loading={saving}>Save changes</Button>
        </form>

        <div className="space-y-6">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Live preview</p>
            <div className="overflow-hidden rounded-3xl text-white shadow-card" style={{ background: `linear-gradient(150deg, ${theme.from}, ${theme.to})` }}>
              <div className="relative p-6">
                <img src={theme.banner} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-lighten" />
                <div className="relative">
                  <span className="grid h-11 w-11 place-items-center rounded-xl text-lg font-extrabold" style={{ background: form.brandAccent }}>{(form.businessName || 'B')[0].toUpperCase()}</span>
                  <p className="mt-4 text-[11px] font-bold uppercase tracking-widest opacity-70">Book online</p>
                  <h3 className="mt-1 text-2xl font-extrabold leading-tight">{form.businessName || 'Your business'}</h3>
                  <p className="mt-2 line-clamp-3 text-sm opacity-80">{form.businessDescription || 'Your description appears here.'}</p>
                  <div className="mt-5 rounded-xl py-2.5 text-center text-sm font-bold" style={{ background: form.brandAccent }}>Book a time</div>
                </div>
              </div>
            </div>
          </div>

          <Card className="p-6">
            <h2 className="text-lg font-extrabold">Integrations</h2>
            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center gap-3">
                  <img src={art.googleCalendar} alt="" className="h-10 w-10 object-contain" />
                  <div className="flex-1">
                    <p className="text-sm font-bold">Google Calendar</p>
                    <p className="text-xs text-slate-500">Adds confirmed bookings to your calendar</p>
                  </div>
                  {user?.googleCalendarConnected && <Badge tone="green">Connected</Badge>}
                </div>
                <div className="mt-3">
                  {user?.googleCalendarConnected ? (
                    <Button size="sm" variant="secondary" icon={Unplug} loading={calendarBusy} onClick={disconnectCalendar}>Disconnect</Button>
                  ) : user?.googleConfigured ? (
                    <Button size="sm" loading={calendarBusy} onClick={connectCalendar}>Connect calendar</Button>
                  ) : (
                    <p className="text-xs text-slate-500">Not configured on this server. Customers still get an add-to-calendar link.</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 p-4">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#635bff]/10 text-[#635bff]"><CreditCard size={20} /></span>
                <div className="flex-1">
                  <p className="text-sm font-bold">Stripe payments</p>
                  <p className="text-xs text-slate-500">Managed by the platform</p>
                </div>
                <Badge tone={user?.stripeConfigured ? 'green' : 'amber'}>{user?.stripeConfigured ? 'Active' : 'Not set up'}</Badge>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
