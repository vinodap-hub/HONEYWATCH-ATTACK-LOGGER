import { supabase } from './supabase';
import type {
  AttackLog,
  BlockedIP,
  DashboardStats,
  HoneypotSettings,
  User,
} from '@/types';

// ---------- Auth ----------
export async function register(name: string, email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
  if (error) throw error;
  const u = data.user;
  if (!u) throw new Error('Registration failed');
  return {
    token: data.session?.access_token ?? '',
    user: {
      id: parseInt(u.id.slice(0, 8), 16) || 0,
      name,
      email: u.email ?? email,
      created_at: u.created_at ?? new Date().toISOString(),
    } as User,
  };
}

export async function login(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const u = data.user;
  if (!u) throw new Error('Login failed');
  return {
    token: data.session?.access_token ?? '',
    user: {
      id: parseInt(u.id.slice(0, 8), 16) || 0,
      name: (u.user_metadata?.name as string) ?? email.split('@')[0],
      email: u.email ?? email,
      created_at: u.created_at ?? new Date().toISOString(),
    } as User,
  };
}

export async function fetchProfile(): Promise<User> {
  const { data } = await supabase.auth.getUser();
  const u = data.user;
  if (!u) throw new Error('Not authenticated');
  const uid = u.id.slice(0, 8);
  return {
    id: Number(parseInt(uid, 16)) || 0,
    name: (u.user_metadata?.name as string) ?? u.email?.split('@')[0] ?? 'Analyst',
    email: u.email ?? '',
    created_at: u.created_at ?? new Date().toISOString(),
  };
}

// ---------- Dashboard ----------
export async function fetchDashboard(): Promise<DashboardStats> {
  const [{ count: total }, { count: todayCount }, uniqueRes, { count: blockedCount }, settings] =
    await Promise.all([
      supabase.from('attack_logs').select('*', { count: 'exact', head: true }),
      supabase
        .from('attack_logs')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', new Date(new Date().setHours(0, 0, 0, 0)).toISOString()),
      supabase.from('attack_logs').select('ip_address'),
      supabase.from('blocked_ips').select('*', { count: 'exact', head: true }),
      fetchSettings(),
    ]);

  const uniqueIPs = new Set(uniqueRes.data?.map((r) => r.ip_address) ?? []).size;

  return {
    totalAttacks: total ?? 0,
    todayAttacks: todayCount ?? 0,
    uniqueIPs,
    blockedIPs: blockedCount ?? 0,
    activeHoneypots: settings.honeypot_status ? settings.ports.length : 0,
  };
}

export async function fetchStatistics() {
  const { data: attacks } = await supabase
    .from('attack_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(2000);

  const rows = attacks ?? [];
  const byKey = (key: keyof (typeof rows)[0]) => {
    const map = new Map<string, number>();
    rows.forEach((a) => {
      const v = String(a[key] ?? '');
      if (!v) return;
      map.set(v, (map.get(v) ?? 0) + 1);
    });
    return Array.from(map, ([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
  };

  const now = Date.now();
  const buckets = new Array(24).fill(0);
  rows.forEach((a) => {
    const h = Math.floor((now - +new Date(a.created_at)) / 3600_000);
    if (h >= 0 && h < 24) buckets[23 - h]++;
  });
  const timeline = buckets.map((count, i) => ({
    label: `${(new Date().getHours() - 23 + i + 24) % 24}h`,
    count,
  }));

  return {
    timeline,
    attackTypes: byKey('attack_type'),
    countries: byKey('country'),
    ports: byKey('port'),
    protocols: byKey('protocol'),
    riskLevels: byKey('risk_level'),
  };
}

// ---------- Attacks ----------
export async function fetchAttacks(): Promise<AttackLog[]> {
  const { data, error } = await supabase
    .from('attack_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(2000);
  if (error) throw error;
  return (data ?? []).map(mapAttack);
}

export async function deleteAttack(id: number): Promise<void> {
  const { error } = await supabase.from('attack_logs').delete().eq('id', id);
  if (error) throw error;
}

// ---------- Blocked IPs ----------
export async function fetchBlocked(): Promise<BlockedIP[]> {
  const { data, error } = await supabase
    .from('blocked_ips')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((b) => ({
    id: b.id,
    ip: b.ip,
    reason: b.reason ?? '',
    created_at: b.created_at,
  }));
}

export async function blockIp(ip: string, reason: string): Promise<BlockedIP> {
  const { data, error } = await supabase
    .from('blocked_ips')
    .insert({ ip, reason: reason || 'Manual block' })
    .select()
    .single();
  if (error) {
    // already blocked — return existing
    if (error.code === '23505') {
      const { data: existing } = await supabase.from('blocked_ips').select('*').eq('ip', ip).maybeSingle();
      if (existing) return { id: existing.id, ip: existing.ip, reason: existing.reason ?? '', created_at: existing.created_at };
    }
    throw error;
  }
  return { id: data.id, ip: data.ip, reason: data.reason ?? '', created_at: data.created_at };
}

export async function unblockIp(ip: string): Promise<void> {
  const { error } = await supabase.from('blocked_ips').delete().eq('ip', ip);
  if (error) throw error;
}

// ---------- Map ----------
export async function fetchMap(): Promise<AttackLog[]> {
  const { data, error } = await supabase
    .from('attack_logs')
    .select('*')
    .not('latitude', 'is', null)
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) throw error;
  return (data ?? []).map(mapAttack);
}

// ---------- Settings ----------
export async function fetchSettings(): Promise<HoneypotSettings> {
  const { data, error } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle();
  if (error) throw error;
  if (!data) {
    return { honeypot_status: true, ports: [22, 23, 80, 443, 445, 3389], notifications: true };
  }
  return {
    honeypot_status: data.honeypot_status,
    ports: (data.ports ?? '22,23,80,443,445,3389').split(',').map(Number).filter(Boolean),
    notifications: data.notifications,
  };
}

export async function updateSettings(s: HoneypotSettings): Promise<HoneypotSettings> {
  const payload = {
    id: 1,
    honeypot_status: s.honeypot_status,
    ports: s.ports.join(','),
    notifications: s.notifications,
  };
  const { data, error } = await supabase
    .from('settings')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();
  if (error) throw error;
  return {
    honeypot_status: data.honeypot_status,
    ports: (data.ports ?? '22,23,80,443,445,3389').split(',').map(Number).filter(Boolean),
    notifications: data.notifications,
  };
}

// ---------- Live feed (poll newest attack) ----------
export async function pollLiveAttack(): Promise<AttackLog | null> {
  const { data } = await supabase
    .from('attack_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? mapAttack(data) : null;
}

// ---------- Mapper ----------
function mapAttack(r: any): AttackLog {
  return {
    id: r.id,
    ip_address: r.ip_address,
    country: r.country ?? '',
    countryCode: r.country_code ?? '',
    city: r.city ?? '',
    latitude: r.latitude ?? 0,
    longitude: r.longitude ?? 0,
    isp: r.isp ?? '',
    hostname: r.hostname ?? '',
    attack_type: r.attack_type ?? 'Unknown',
    protocol: r.protocol ?? 'TCP',
    port: r.port ?? 0,
    raw_data: r.raw_data ?? '',
    risk_level: r.risk_level ?? 'Low',
    connection_status: r.connection_status ?? 'Closed',
    os: r.os ?? 'Unknown',
    created_at: r.created_at,
  };
}
