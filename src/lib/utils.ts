import type { RiskLevel } from '@/types';

export const riskColor: Record<RiskLevel, string> = {
  Critical: 'text-danger-400 bg-danger-500/10 border-danger-500/30',
  High: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
  Medium: 'text-warn-400 bg-warn-500/10 border-warn-500/30',
  Low: 'text-ok-400 bg-ok-500/10 border-ok-500/30',
};

export const riskDot: Record<RiskLevel, string> = {
  Critical: 'bg-danger-500',
  High: 'bg-orange-500',
  Medium: 'bg-warn-500',
  Low: 'bg-ok-500',
};

export function timeAgo(iso: string): string {
  const diff = Date.now() - +new Date(iso);
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
