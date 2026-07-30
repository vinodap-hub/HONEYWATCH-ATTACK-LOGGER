import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import { fetchMap } from '@/lib/api';
import { formatDate, riskDot } from '@/lib/utils';
import type { AttackLog } from '@/types';

// Fix default marker icons for bundlers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const RISK_HEX: Record<string, string> = {
  Critical: '#ef4444',
  High: '#f97316',
  Medium: '#f59e0b',
  Low: '#22c55e',
};

export function MapPage() {
  const [attacks, setAttacks] = useState<AttackLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMap().then((d) => {
      setAttacks(d);
      setLoading(false);
    });
  }, []);

  // dedupe by lat/lng to avoid stacking thousands of identical markers
  const points = useMemo(() => {
    const map = new Map<string, AttackLog>();
    attacks.forEach((a) => {
      const key = `${a.latitude.toFixed(2)},${a.longitude.toFixed(2)}`;
      if (!map.has(key)) map.set(key, a);
    });
    return Array.from(map.values()).slice(0, 300);
  }, [attacks]);

  const counts = useMemo(() => {
    const c = new Map<string, number>();
    attacks.forEach((a) => c.set(a.country, (c.get(a.country) ?? 0) + 1));
    return Array.from(c, ([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 8);
  }, [attacks]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Attack Map</h1>
        <p className="mt-1 text-sm text-slate-500">Geolocated attacker origins. Click a marker for details.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <div className="overflow-hidden rounded-2xl border border-ink-500/60 bg-ink-700/60 shadow-card lg:col-span-3">
          <div className="h-[560px] w-full">
            {!loading && (
              <MapContainer center={[20, 10]} zoom={2} minZoom={2} scrollWheelZoom className="h-full w-full">
                <TileLayer
                  attribution='&copy; OpenStreetMap'
                  url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                />
                {points.map((a) => (
                  <CircleMarker
                    key={a.id}
                    center={[a.latitude, a.longitude]}
                    radius={7}
                    pathOptions={{ color: RISK_HEX[a.risk_level], fillColor: RISK_HEX[a.risk_level], fillOpacity: 0.7, weight: 1.5 }}
                  >
                    <Tooltip direction="top" offset={[0, -6]}>
                      {a.ip_address} · {a.country}
                    </Tooltip>
                    <Popup>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`h-2 w-2 rounded-full ${riskDot[a.risk_level]}`} />
                          <span className="font-mono text-sm">{a.ip_address}</span>
                        </div>
                        <div className="text-xs text-slate-400">{a.city}, {a.country}</div>
                        <div className="text-xs">{a.attack_type} · port {a.port}</div>
                        <div className="text-xs text-slate-500">{formatDate(a.created_at)}</div>
                        <div className="text-xs text-slate-500">{a.isp}</div>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}
              </MapContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-ink-500/60 bg-ink-700/60 p-5 shadow-card">
          <h3 className="text-sm font-semibold text-white">Top Origins</h3>
          <div className="mt-4 space-y-3">
            {counts.map((c) => {
              const max = counts[0]?.count || 1;
              return (
                <div key={c.label}>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">{c.label}</span>
                    <span className="font-mono text-slate-400">{c.count}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-600">
                    <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${(c.count / max) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-6 border-t border-ink-500/60 pt-4">
            <div className="text-xs text-slate-500">Legend</div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              {Object.entries(RISK_HEX).map(([k, v]) => (
                <div key={k} className="flex items-center gap-2 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: v }} /> {k}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
