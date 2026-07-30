import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import { AuthShell, Field } from './LoginPage';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <AuthShell title="Reset your password">
      {sent ? (
        <div className="space-y-5 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-ok-500" />
          <p className="text-slate-300">
            If an account exists for <span className="font-medium text-white">{email}</span>, a reset link is on its way.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl border border-ink-500/60 bg-ink-600/50 px-5 py-2.5 text-sm text-slate-200 hover:bg-ink-500/60"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
          className="space-y-5"
        >
          <p className="text-sm text-slate-500">Enter your email and we'll send you a reset link.</p>
          <Field icon={Mail} label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" />
          <button className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-400 to-brand-600 py-3 font-semibold text-ink-900 transition hover:shadow-glow">
            Send reset link
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </button>
          <p className="text-center text-sm text-slate-500">
            <Link to="/login" className="text-brand-400 hover:text-brand-300">
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
