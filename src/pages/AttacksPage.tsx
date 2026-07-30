import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Trash2,
  ShieldBan,
  Download,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  FileText,
  FileSpreadsheet,
  FileDown,
  X,
} from 'lucide-react';
import { Panel } from '@/pages/DashboardPage';
import { fetchAttacks, deleteAttack, blockIp } from '@/lib/api';
import { downloadFile, formatDate, riskColor } from '@/lib/utils';
import type { AttackLog, RiskLevel } from '@/types';

const PAGE_SIZE = 12;
const RISK_OPTIONS: RiskLevel[] = ['Critical', 'High', 'Medium', 'Low'];

type SortKey = 'created_at' | 'ip_address' | 'port' | 'risk_level' | 'country' | 'attack_type';

export function AttacksPage() {
  const [attacks, setAttacks] = useState<AttackLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ country: '', type: '', risk: '', port: '', date: '' });
  const [sortKey, setSortKey] = useState<SortKey>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AttackLog | null>(null);

  useEffect(() => {
    fetchAttacks().then((d) => {
      setAttacks(d);
      setLoading(false);
    });
  }, []);

  const countries = useMemo(() => Array.from(new Set(attacks.map((a) => a.country))).sort(), [attacks]);
  const types = useMemo(() => Array.from(new Set(attacks.map((a) => a.attack_type))).sort(), [attacks]);
  const ports = useMemo(() => Array.from(new Set(attacks.map((a) => String(a.port)))).sort((x, y) => +x - +y), [attacks]);

  const filtered = useMemo(() => {
    let out = attacks.filter((a) => {
      if (search) {
        const q = search.toLowerCase();
        if (!a.ip_address.includes(q) && !a.country.toLowerCase().includes(q) && !a.attack_type.toLowerCase().includes(q) && !a.isp.toLowerCase().includes(q))
          return false;
      }
      if (filters.country && a.country !== filters.country) return false;
      if (filters.type && a.attack_type !== filters.type) return false;
      if (filters.risk && a.risk_level !== filters.risk) return false;
      if (filters.port && String(a.port) !== filters.port) return false;
      if (filters.date) {
        const d = new Date(a.created_at).toISOString().slice(0, 10);
        if (d !== filters.date) return false;
      }
      return true;
    });
    const dir = sortDir === 'asc' ? 1 : -1;
    out = [...out].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (sortKey === 'port') return (+av - +bv) * dir;
      if (sortKey === 'created_at') return (+new Date(av as string) - +new Date(bv as string)) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
    return out;
  }, [attacks, search, filters, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [search, filters, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  }

  async function handleDelete(id: number) {
    await deleteAttack(id);
    setAttacks((prev) => prev.filter((a) => a.id !== id));
  }

  async function handleBlock(ip: string) {
    await blockIp(ip, 'Blocked from attack logs');
  }

  function exportCSV() {
    const headers = ['id', 'ip_address', 'country', 'city', 'latitude', 'longitude', 'isp', 'hostname', 'attack_type', 'protocol', 'port', 'risk_level', 'connection_status', 'os', 'created_at'];
    const rows = filtered.map((a) => headers.map((h) => `"${String((a as any)[h] ?? '').replace(/"/g, '""')}"`).join(','));
    downloadFile('attacks.csv', [headers.join(','), ...rows].join('\n'), 'text/csv');
  }

  function exportExcel() {
    // Excel opens CSV with .xls extension fine
    const headers = ['id', 'ip_address', 'country', 'city', 'attack_type', 'protocol', 'port', 'risk_level', 'created_at'];
    const rows = filtered.map((a) => headers.map((h) => `"${String((a as any)[h] ?? '').replace(/"/g, '""')}"`).join(','));
    downloadFile('attacks.xls', [headers.join(','), ...rows].join('\n'), 'application/vnd.ms-excel');
  }

  function exportPDF() {
    // Simple printable HTML -> open in new window for browser "Save as PDF"
    const win = window.open('', '_blank');
    if (!win) return;
    const rows = filtered
      .map(
        (a) =>
          `<tr><td>${a.ip_address}</td><td>${a.country}</td><td>${a.attack_type}</td><td>${a.port}</td><td>${a.risk_level}</td><td>${formatDate(a.created_at)}</td></tr>`,
      )
      .join('');
    win.document.write(`<html><head><title>Attack Logs</title><style>body{font-family:sans-serif;padding:24px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;font-size:12px}h1{color:#0e7490}</style></head><body><h1>HoneyWatch — Attack Logs</h1><p>${filtered.length} records · ${new Date().toLocaleString()}</p><table><thead><tr><th>IP</th><th>Country</th><th>Type</th><th>Port</th><th>Risk</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table></body></html>`);
    win.document.close();
    win.print();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">Attack Logs</h1>
          <p className="mt-1 text-sm text-slate-500">{filtered.length} records matched.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportBtn icon={FileText} label="CSV" onClick={exportCSV} />
          <ExportBtn icon={FileSpreadsheet} label="Excel" onClick={exportExcel} />
          <ExportBtn icon={FileDown} label="PDF" onClick={exportPDF} />
        </div>
      </div>

      <Panel title="Filters">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search IP, country, ISP…"
              className="w-full rounded-xl border border-ink-500/60 bg-ink-600/50 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-600 focus:border-brand-500/60 focus:outline-none"
            />
          </div>
          <Select value={filters.country} onChange={(v) => setFilters((f) => ({ ...f, country: v }))} options={countries} placeholder="All countries" />
          <Select value={filters.type} onChange={(v) => setFilters((f) => ({ ...f, type: v }))} options={types} placeholder="All types" />
          <Select value={filters.risk} onChange={(v) => setFilters((f) => ({ ...f, risk: v }))} options={RISK_OPTIONS} placeholder="All risk" />
          <Select value={filters.port} onChange={(v) => setFilters((f) => ({ ...f, port: v }))} options={ports} placeholder="All ports" />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={filters.date}
            onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value }))}
            className="rounded-xl border border-ink-500/60 bg-ink-600/50 px-3 py-2 text-sm text-white focus:border-brand-500/60 focus:outline-none"
          />
          {(Object.values(filters).some(Boolean) || search) && (
            <button
              onClick={() => {
                setFilters({ country: '', type: '', risk: '', port: '', date: '' });
                setSearch('');
              }}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" /> Clear filters
            </button>
          )}
        </div>
      </Panel>

      <Panel title="Logs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-500/60 text-xs uppercase tracking-wider text-slate-500">
                <Th label="IP" onClick={() => toggleSort('ip_address')} active={sortKey === 'ip_address'} dir={sortDir} />
                <th className="px-3 py-3">Country</th>
                <Th label="Type" onClick={() => toggleSort('attack_type')} active={false} dir={sortDir} />
                <Th label="Port" onClick={() => toggleSort('port')} active={sortKey === 'port'} dir={sortDir} />
                <Th label="Risk" onClick={() => toggleSort('risk_level')} active={sortKey === 'risk_level'} dir={sortDir} />
                <Th label="Time" onClick={() => toggleSort('created_at')} active={sortKey === 'created_at'} dir={sortDir} />
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-500/30">
              {loading && (
                <tr>
                  <td colSpan={7} className="px-3 py-10 text-center text-slate-500">Loading…</td>
                </tr>
              )}
              {!loading && pageItems.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-10 text-center text-slate-500">No matching records.</td>
                </tr>
              )}
              {pageItems.map((a) => (
                <tr key={a.id} className="group transition hover:bg-ink-600/30">
                  <td className="px-3 py-3 font-mono text-white">{a.ip_address}</td>
                  <td className="px-3 py-3 text-slate-300">{a.country}</td>
                  <td className="px-3 py-3 text-slate-300">{a.attack_type}</td>
                  <td className="px-3 py-3 font-mono text-slate-300">{a.port}</td>
                  <td className="px-3 py-3">
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs ${riskColor[a.risk_level]}`}>{a.risk_level}</span>
                  </td>
                  <td className="px-3 py-3 text-slate-400">{formatDate(a.created_at)}</td>
                  <td className="px-3 py-3">
                    <div className="flex justify-end gap-1.5 opacity-0 transition group-hover:opacity-100">
                      <button onClick={() => setSelected(a)} title="View" className="rounded-lg border border-ink-500/60 bg-ink-600/50 p-1.5 text-slate-300 hover:text-white">
                        <Search className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => handleBlock(a.ip_address)} title="Block IP" className="rounded-lg border border-ink-500/60 bg-ink-600/50 p-1.5 text-warn-400 hover:text-warn-500">
                        <ShieldBan className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => handleDelete(a.id)} title="Delete" className="rounded-lg border border-ink-500/60 bg-ink-600/50 p-1.5 text-danger-400 hover:text-danger-500">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-4 flex items-center justify-between text-sm text-slate-400">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-1.5">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="grid h-9 w-9 place-items-center rounded-lg border border-ink-500/60 bg-ink-600/50 disabled:opacity-40 hover:bg-ink-500/60"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="grid h-9 w-9 place-items-center rounded-lg border border-ink-500/60 bg-ink-600/50 disabled:opacity-40 hover:bg-ink-500/60"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Panel>

      {selected && <AttackDetail attack={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function Th({ label, onClick, active, dir }: { label: string; onClick: () => void; active: boolean; dir: 'asc' | 'desc' }) {
  return (
    <th className="px-3 py-3">
      <button onClick={onClick} className="inline-flex items-center gap-1 hover:text-white">
        {label}
        <ArrowUpDown className={`h-3 w-3 ${active ? 'text-brand-400' : 'text-slate-600'}`} />
        {active && <span className="text-brand-400">{dir === 'asc' ? '↑' : '↓'}</span>}
      </button>
    </th>
  );
}

function Select({ value, onChange, options, placeholder }: { value: string; onChange: (v: string) => void; options: (string | number)[]; placeholder: string }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-xl border border-ink-500/60 bg-ink-600/50 px-3 py-2.5 text-sm text-white focus:border-brand-500/60 focus:outline-none"
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={String(o)} value={String(o)}>{String(o)}</option>
      ))}
    </select>
  );
}

function ExportBtn({ icon: Icon, label, onClick }: { icon: React.ComponentType<{ className?: string }>; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-xl border border-ink-500/60 bg-ink-700/60 px-3.5 py-2 text-sm text-slate-200 hover:bg-ink-600/60"
    >
      <Icon className="h-4 w-4 text-brand-400" /> {label}
    </button>
  );
}

function AttackDetail({ attack, onClose }: { attack: AttackLog; onClose: () => void }) {
  const rows: [string, string][] = [
    ['IP Address', attack.ip_address],
    ['Country', `${attack.country} (${attack.countryCode})`],
    ['City', attack.city],
    ['Coordinates', `${attack.latitude}, ${attack.longitude}`],
    ['ISP', attack.isp],
    ['Hostname', attack.hostname],
    ['Attack Type', attack.attack_type],
    ['Protocol', attack.protocol],
    ['Port', String(attack.port)],
    ['Risk Level', attack.risk_level],
    ['Connection', attack.connection_status],
    ['OS', attack.os],
    ['Timestamp', formatDate(attack.created_at)],
  ];
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.96, y: 10 }}
        animate={{ scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-ink-500/60 bg-ink-700/95 p-6 shadow-card"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Attack detail</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k} className="rounded-xl bg-ink-600/40 px-3 py-2">
              <div className="text-xs text-slate-500">{k}</div>
              <div className="truncate text-sm text-slate-200">{v}</div>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <div className="text-xs text-slate-500">Raw request</div>
          <pre className="mt-1 max-h-40 overflow-auto rounded-xl bg-ink-900 p-3 font-mono text-xs text-slate-300">{attack.raw_data}</pre>
        </div>
      </motion.div>
    </motion.div>
  );
}
