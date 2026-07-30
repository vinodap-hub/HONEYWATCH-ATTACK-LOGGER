import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  CalendarClock,
  Globe2,
  ShieldBan,
  ServerCog,
  Flame,
  ArrowUpRight,
} from 'lucide-react';
import { StatCard } from '@/components/StatCard';
import { TimelineChart, BarChartH, HBarChart, RiskDoughnut } from '@/components/Charts';
import { fetchDashboard, fetchStatistics, fetchAttacks } from '@/lib/api';
import { timeAgo, riskDot } from '@/lib/utils';
import type { DashboardStats, AttackLog, RiskLevel } from '@/types';

interface Stats {
  timeline: { label: string; count: number }[];
  attackTypes: { label: string; count: number }[];
  countries: { label: string; count: number }[];
  ports: { label: string; count: number }[];
  protocols: { label: string; count: number }[];
  riskLevels: { label: string; count: number }[];
}

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chart, setChart] = useState<Stats | null>(null);
  const [feed, setFeed] = useState<AttackLog[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      const [s, c, f] = await Promise.all([fetchDashboard(), fetchStatistics(), fetchAttacks()]);
      if (!active) return;
      setStats(s);
      setChart(c as Stats);
      setFeed(f.slice(0, 8));
    }
    load();
    const t = setInterval(load, 5000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Real-time overview of honeypot activity.</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-ink-500/60 bg-ink-700/60 px-3 py-1.5 text-xs text-slate-400">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok-500 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-ok-500" />
          </span>
          Auto-refresh · 5s
        </span>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total Attacks" value={stats?.totalAttacks ?? '—'} icon={Activity} accent="text-brand-400" />
        <StatCard label="Today's Attacks" value={stats?.todayAttacks ?? '—'} icon={CalendarClock} accent="text-warn-400" delta="last 24h" />
        <StatCard label="Unique IPs" value={stats?.uniqueIPs ?? '—'} icon={Globe2} accent="text-brand-300" />
        <StatCard label="Blocked IPs" value={stats?.blockedIPs ?? '—'} icon={ShieldBan} accent="text-danger-400" />
        <StatCard label="Active Honeypots" value={stats?.activeHoneypots ?? '—'} icon={ServerCog} accent="text-ok-400" />
      </div>

      {/* Charts row 1 */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title="Attack Timeline" subtitle="Last 24 hours">
          <div className="h-72">
            {chart && <TimelineChart data={chart.timeline} />}
          </div>
        </Panel>
        <Panel title="Risk Levels" subtitle="By severity">
          <div className="h-72">
            {chart && <RiskDoughnut data={chart.riskLevels} />}
          </div>
        </Panel>
      </div>

      {/* Charts row 2 */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Attack Types" subtitle="Top categories">
          <div className="h-72">
            {chart && <BarChartH data={chart.attackTypes} />}
          </div>
        </Panel>
        <Panel title="Top Countries" subtitle="Attack origin">
          <div className="h-72">
            {chart && <BarChartH data={chart.countries.slice(0, 8)} />}
          </div>
        </Panel>
        <Panel title="Targeted Ports" subtitle="By frequency">
          <div className="h-72">
            {chart && <HBarChart data={chart.ports.slice(0, 8)} />}
          </div>
        </Panel>
      </div>

      {/* Live feed */}
      <Panel title="Live Attack Feed" subtitle="Newest first" icon={Flame}>
        <div className="divide-y divide-ink-500/40">
          {feed.length === 0 && <div className="px-2 py-8 text-center text-sm text-slate-500">No attacks recorded yet.</div>}
          {feed.map((a) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-4 px-2 py-3"
            >
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${riskDot[a.risk_level as RiskLevel]}`} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm text-white">{a.ip_address}</span>
                  <span className="rounded bg-ink-600 px-1.5 py-0.5 text-[10px] text-slate-400">{a.countryCode}</span>
                </div>
                <div className="truncate text-xs text-slate-500">
                  {a.attack_type} · {a.city}, {a.country} · port {a.port}
                </div>
              </div>
              <div className="hidden text-right text-xs text-slate-500 sm:block">{timeAgo(a.created_at)}</div>
              <ArrowUpRight className="h-4 w-4 text-slate-600" />
            </motion.div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  icon: Icon,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl border border-ink-500/60 bg-ink-700/60 p-5 shadow-card backdrop-blur ${className}`}
    >
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            {Icon && <Icon className="h-4 w-4 text-brand-400" />}
            {title}
          </h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {children}
    </motion.section>
  );
}
