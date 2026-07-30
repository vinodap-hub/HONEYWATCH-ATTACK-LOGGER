export type RiskLevel = 'Critical' | 'High' | 'Medium' | 'Low';
export type AttackType =
  | 'Brute Force'
  | 'SSH Attempt'
  | 'Port Scan'
  | 'Telnet Attempt'
  | 'Web Probe'
  | 'SMB Attempt'
  | 'RDP Attempt'
  | 'Botnet C2'
  | 'Unknown';
export type Protocol = 'TCP' | 'UDP' | 'HTTP' | 'HTTPS';
export type ConnectionStatus = 'Established' | 'Closed' | 'Timeout' | 'Refused';

export interface AttackLog {
  id: number;
  ip_address: string;
  country: string;
  countryCode: string;
  city: string;
  latitude: number;
  longitude: number;
  isp: string;
  hostname: string;
  attack_type: AttackType;
  protocol: Protocol;
  port: number;
  raw_data: string;
  risk_level: RiskLevel;
  connection_status: ConnectionStatus;
  os: string;
  created_at: string; // ISO
}

export interface BlockedIP {
  id: number;
  ip: string;
  reason: string;
  created_at: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export interface DashboardStats {
  totalAttacks: number;
  todayAttacks: number;
  uniqueIPs: number;
  blockedIPs: number;
  activeHoneypots: number;
}

export interface AttackTimelinePoint {
  label: string;
  count: number;
}

export interface ChartStat<T extends string | number> {
  label: T;
  count: number;
}

export interface HoneypotSettings {
  honeypot_status: boolean;
  ports: number[];
  notifications: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
}
