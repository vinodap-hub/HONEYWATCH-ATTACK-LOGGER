import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldBan, Trash2, Plus, ShieldOff } from 'lucide-react';
import { Panel } from '@/pages/DashboardPage';
import { fetchBlocked, blockIp, unblockIp } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { BlockedIP } from '@/types';

export function BlockedIPsPage() {
  const [list, setList] = useState<BlockedIP[]>([]);
  const [ip, setIp] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBlocked().then((d) => {
      setList(d);
      setLoading(false);
    });
  }, []);

  async function handleBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!ip) return;
    const entry = await blockIp(ip, reason || 'Manual block');
    setList((prev) => (prev.some((b) => b.ip === entry.ip) ? prev : [entry, ...prev]));
    setIp('');
    setReason('');
  }

  async function handleUnblock(ip: string) {
    await unblockIp(ip);
    setList((prev) => prev.filter((b) => b.ip !== ip));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Blocked IPs</h1>
        <p className="mt-1 text-sm text-slate-500">Manually block or unblock attacker IP addresses.</p>
      </div>

      <Panel title="Block a new IP">
        <form onSubmit={handleBlock} className="grid gap-3 md:grid-cols-3">
          <input
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            placeholder="e.g. 45.155.205.233"
            className="rounded-xl border border-ink-500/60 bg-ink-600/50 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-brand-500/60 focus:outline-none"
          />
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (optional)"
            className="rounded-xl border border-ink-500/60 bg-ink-600/50 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-brand-500/60 focus:outline-none"
          />
          <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-danger-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-danger-600">
            <Plus className="h-4 w-4" /> Block IP
          </button>
        </form>
      </Panel>

      <Panel title={`Blocked list (${list.length})`} icon={ShieldBan}>
        {loading && <div className="py-10 text-center text-slate-500">Loading…</div>}
        {!loading && list.length === 0 && (
          <div className="flex flex-col items-center py-12 text-slate-500">
            <ShieldOff className="h-10 w-10 text-slate-600" />
            <p className="mt-3 text-sm">No blocked IPs.</p>
          </div>
        )}
        <div className="divide-y divide-ink-500/40">
          {list.map((b) => (
            <motion.div
              key={b.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-4 px-2 py-3"
            >
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-danger-500/10 text-danger-400">
                <ShieldBan className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-mono text-sm text-white">{b.ip}</div>
                <div className="truncate text-xs text-slate-500">{b.reason}</div>
              </div>
              <div className="hidden text-xs text-slate-500 sm:block">{formatDate(b.created_at)}</div>
              <button
                onClick={() => handleUnblock(b.ip)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-ink-500/60 bg-ink-600/50 px-3 py-1.5 text-xs text-slate-300 hover:text-danger-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> Unblock
              </button>
            </motion.div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
