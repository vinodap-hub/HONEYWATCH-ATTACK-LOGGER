import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

interface Props {
  label: string;
  value: number | string;
  icon: LucideIcon;
  accent?: string;
  delta?: string;
  children?: ReactNode;
}

export function StatCard({ label, value, icon: Icon, accent = 'text-brand-400', delta }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="relative overflow-hidden rounded-2xl border border-ink-500/60 bg-ink-700/60 p-5 shadow-card backdrop-blur"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-white">{value}</p>
          {delta && <p className="mt-1 text-xs text-slate-500">{delta}</p>}
        </div>
        <div className={`grid h-11 w-11 place-items-center rounded-xl bg-ink-600 ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-brand-500/5 blur-2xl" />
    </motion.div>
  );
}
