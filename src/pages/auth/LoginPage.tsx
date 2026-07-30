import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, ArrowRight, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Logo } from '@/components/Logo';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.message ?? 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field icon={Mail} label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" />
        <Field icon={Lock} label="Password" type="password" value={password} onChange={setPassword} placeholder="••••••••" />
        {error && <p className="text-sm text-danger-400">{error}</p>}
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-slate-400">
            <input type="checkbox" className="h-3.5 w-3.5 rounded border-ink-400 bg-ink-600 accent-brand-500" /> Remember me
          </label>
          <Link to="/forgot-password" className="text-brand-400 hover:text-brand-300">
            Forgot password?
          </Link>
        </div>
        <button
          disabled={loading}
          className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-400 to-brand-600 py-3 font-semibold text-ink-900 transition hover:shadow-glow disabled:opacity-60"
        >
          {loading ? 'Signing in…' : 'Sign in'}
          <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </button>
        <p className="text-center text-sm text-slate-500">
          No account?{' '}
          <Link to="/register" className="text-brand-400 hover:text-brand-300">
            Create one
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function AuthShell({ children, title = 'Welcome back' }: { children: React.ReactNode; title?: string }) {
  return (
    <div className="relative grid min-h-screen lg:grid-cols-2">
      {/* Left visual */}
      <div className="relative hidden overflow-hidden bg-ink-900 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(34,211,238,0.12),transparent_60%),radial-gradient(circle_at_70%_80%,rgba(8,145,178,0.12),transparent_60%)]" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Logo />
          <div>
            <ShieldAlert className="h-12 w-12 text-brand-400" />
            <h2 className="mt-6 text-3xl font-semibold leading-tight text-white">
              See every attacker.
              <br />
              <span className="text-brand-400">Log every move.</span>
            </h2>
            <p className="mt-4 max-w-md text-slate-400">
              A deception-based threat intelligence platform that lures, records, and visualizes malicious activity
              against your infrastructure in real time.
            </p>
          </div>
          <div className="flex gap-6 text-xs text-slate-500">
            <span>22 · 23 · 80 · 443 · 445 · 3389</span>
          </div>
        </div>
      </div>
      {/* Right form */}
      <div className="flex items-center justify-center bg-ink-800 p-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-2xl border border-ink-500/60 bg-ink-700/60 p-8 shadow-card backdrop-blur"
        >
          <div className="lg:hidden">
            <Logo />
          </div>
          <h1 className="mt-6 text-2xl font-semibold text-white">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">HoneyWatch Attack Logger</p>
          <div className="mt-8">{children}</div>
        </motion.div>
      </div>
    </div>
  );
}

export function Field({
  icon: Icon,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">{label}</span>
      <div className="flex items-center gap-2 rounded-xl border border-ink-500/60 bg-ink-600/50 px-3.5 focus-within:border-brand-500/60 focus-within:ring-1 focus-within:ring-brand-500/40">
        <Icon className="h-4 w-4 text-slate-500" />
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none"
        />
      </div>
    </label>
  );
}
