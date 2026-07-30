import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Power, Bell, Server, Save, Check } from 'lucide-react';
import { Panel } from '@/pages/DashboardPage';
import { fetchSettings, updateSettings } from '@/lib/api';
import type { HoneypotSettings } from '@/types';

const AVAILABLE_PORTS = [21, 22, 23, 25, 80, 443, 445, 3306, 3389, 8080];

export function SettingsPage() {
  const [settings, setSettings] = useState<HoneypotSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchSettings().then(setSettings);
  }, []);

  async function handleSave() {
    if (!settings) return;
    setSaving(true);
    const updated = await updateSettings(settings);
    setSettings(updated);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function togglePort(port: number) {
    if (!settings) return;
    const has = settings.ports.includes(port);
    setSettings({
      ...settings,
      ports: has ? settings.ports.filter((p) => p !== port) : [...settings.ports, port].sort((a, b) => a - b),
    });
  }

  if (!settings) return <div className="text-slate-500">Loading…</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">Settings</h1>
          <p className="mt-1 text-sm text-slate-500">Configure your honeypot and notifications.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-ink-900 hover:bg-brand-400 disabled:opacity-60"
        >
          {saving ? 'Saving…' : <><Save className="h-4 w-4" /> Save changes</>}
          {saved && <Check className="h-4 w-4 text-ok-400" />}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Honeypot status" icon={Power}>
          <Toggle
            label={settings.honeypot_status ? 'Honeypot is running' : 'Honeypot is stopped'}
            desc="When enabled, the honeypot listens on the selected ports and records connections."
            checked={settings.honeypot_status}
            onChange={(v) => setSettings({ ...settings, honeypot_status: v })}
          />
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <span className={`h-2 w-2 rounded-full ${settings.honeypot_status ? 'bg-ok-500' : 'bg-slate-600'}`} />
            {settings.honeypot_status ? 'Active' : 'Inactive'} · {settings.ports.length} ports monitored
          </div>
        </Panel>

        <Panel title="Notifications" icon={Bell}>
          <Toggle
            label="Attack notifications"
            desc="Get alerted in the top bar when new attacks are recorded."
            checked={settings.notifications}
            onChange={(v) => setSettings({ ...settings, notifications: v })}
          />
        </Panel>
      </div>

      <Panel title="Monitored ports" icon={Server}>
        <p className="mb-4 text-sm text-slate-500">Select the TCP ports the honeypot should listen on.</p>
        <div className="flex flex-wrap gap-2">
          {AVAILABLE_PORTS.map((port) => {
            const active = settings.ports.includes(port);
            return (
              <button
                key={port}
                onClick={() => togglePort(port)}
                className={`rounded-xl border px-4 py-2.5 font-mono text-sm transition ${
                  active
                    ? 'border-brand-500/60 bg-brand-500/10 text-brand-300'
                    : 'border-ink-500/60 bg-ink-600/50 text-slate-400 hover:text-slate-200'
                }`}
              >
                {port}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {settings.ports.map((p) => (
            <motion.span
              key={p}
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className="rounded-lg bg-ink-600/60 px-2.5 py-1 font-mono text-xs text-slate-300"
            >
              :{p}
            </motion.span>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Toggle({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-sm font-medium text-white">{label}</div>
        <div className="mt-0.5 text-xs text-slate-500">{desc}</div>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-brand-500' : 'bg-ink-500'}`}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${checked ? 'left-[22px]' : 'left-0.5'}`}
        />
      </button>
    </div>
  );
}
