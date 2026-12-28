import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import Logo from '../components/Logo';
import { Button, Input } from '../components/ui';
import { adminLogin } from '../api/admin';
import { errorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await adminLogin(form);
      localStorage.setItem('adminToken', data.token);
      navigate('/admin', { replace: true });
    } catch (err) {
      toast.error(errorMessage(err, 'Admin login failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-ink px-5">
      <div className="w-full max-w-md rounded-[2rem] bg-white p-8 shadow-2xl sm:p-10">
        <div className="flex items-center justify-between">
          <Logo />
          <span className="flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700"><ShieldCheck size={13} /> Admin</span>
        </div>
        <h1 className="mt-8 text-2xl font-extrabold tracking-tight">Admin sign in</h1>
        <p className="mt-1 text-sm text-slate-500">Review platform revenue and process withdrawals.</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <Input label="Admin email" type="email" icon={Mail} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <Input label="Password" type="password" icon={Lock} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <Button type="submit" size="lg" loading={loading} className="w-full">Sign in</Button>
        </form>
        <Link to="/" className="mt-6 block text-center text-sm font-semibold text-slate-500 hover:text-ink">← Back to site</Link>
      </div>
    </div>
  );
}
