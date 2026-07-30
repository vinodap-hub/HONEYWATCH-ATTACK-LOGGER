import { ShieldAlert } from 'lucide-react';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 shadow-glow">
        <ShieldAlert className="h-5 w-5 text-ink-900" strokeWidth={2.5} />
      </div>
      <div className="leading-tight">
        <div className="font-semibold tracking-tight text-white">HoneyWatch</div>
        <div className="text-[10px] uppercase tracking-[0.18em] text-brand-400/80">Attack Logger</div>
      </div>
    </div>
  );
}
