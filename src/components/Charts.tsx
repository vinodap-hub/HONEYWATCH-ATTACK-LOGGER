import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
);

const grid = 'rgba(148,163,184,0.08)';
const tick = '#64748b';

const baseOpts = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
};

export function TimelineChart({ data }: { data: { label: string; count: number }[] }) {
  return (
    <Line
      data={{
        labels: data.map((d) => d.label),
        datasets: [
          {
            data: data.map((d) => d.count),
            borderColor: '#22d3ee',
            backgroundColor: 'rgba(34,211,238,0.12)',
            fill: true,
            tension: 0.35,
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 4,
          },
        ],
      }}
      options={{
        ...baseOpts,
        plugins: { ...baseOpts.plugins, tooltip: { mode: 'index' as const, intersect: false } },
        scales: {
          x: { grid: { color: grid }, ticks: { color: tick, maxTicksLimit: 12 } },
          y: { grid: { color: grid }, ticks: { color: tick, precision: 0 }, beginAtZero: true },
        },
      }}
    />
  );
}

export function BarChartH({ data }: { data: { label: string; count: number }[] }) {
  return (
    <Bar
      data={{
        labels: data.map((d) => d.label),
        datasets: [
          {
            data: data.map((d) => d.count),
            backgroundColor: '#06b6d4',
            borderRadius: 6,
            barThickness: 'flex',
            maxBarThickness: 26,
          },
        ],
      }}
      options={{
        ...baseOpts,
        indexAxis: 'y' as const,
        scales: {
          x: { grid: { color: grid }, ticks: { color: tick, precision: 0 }, beginAtZero: true },
          y: { grid: { display: false }, ticks: { color: '#cbd5e1' } },
        },
      }}
    />
  );
}

export function HBarChart({ data }: { data: { label: string; count: number }[] }) {
  return (
    <Bar
      data={{
        labels: data.map((d) => d.label),
        datasets: [
          {
            data: data.map((d) => d.count),
            backgroundColor: ['#22d3ee', '#0891b2', '#0e7490', '#155e75', '#164e63', '#1e293b'],
            borderRadius: 6,
          },
        ],
      }}
      options={{
        ...baseOpts,
        scales: {
          x: { grid: { color: grid }, ticks: { color: tick, precision: 0 }, beginAtZero: true },
          y: { grid: { display: false }, ticks: { color: '#cbd5e1' } },
        },
      }}
    />
  );
}

const RISK_COLORS: Record<string, string> = {
  Critical: '#ef4444',
  High: '#f97316',
  Medium: '#f59e0b',
  Low: '#22c55e',
};

export function RiskDoughnut({ data }: { data: { label: string; count: number }[] }) {
  return (
    <Doughnut
      data={{
        labels: data.map((d) => d.label),
        datasets: [
          {
            data: data.map((d) => d.count),
            backgroundColor: data.map((d) => RISK_COLORS[d.label] ?? '#334155'),
            borderColor: '#0f1521',
            borderWidth: 3,
          },
        ],
      }}
      options={{
        ...baseOpts,
        cutout: '68%',
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: { color: '#cbd5e1', boxWidth: 12, padding: 12, font: { size: 11 } },
          },
        },
      }}
    />
  );
}
