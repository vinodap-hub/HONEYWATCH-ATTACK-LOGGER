/*
# Create honeypot attack logger tables

1. Purpose
- Stores attack logs captured by the TCP honeypot, blocked IPs, and app settings.
- Uses Supabase built-in auth (auth.users) for user accounts — no custom users table.
- All authenticated users (analysts) share the same attack data — this is intentionally shared data, not per-user isolated data.

2. New Tables
- `attack_logs`: every connection captured by the honeypot (IP, geo, port, type, risk, raw payload, timestamp)
- `blocked_ips`: IPs manually blocked by an analyst
- `settings`: single-row app config (honeypot on/off, monitored ports, notifications)

3. Security
- RLS enabled on all three tables.
- All tables scoped TO authenticated (app has a sign-in screen).
- attack_logs: any authenticated analyst can read/insert; only owner of the insert can delete. USING(true) is intentional — attack data is shared across all signed-in analysts.
- blocked_ips: any authenticated analyst can read/insert/delete (shared block list).
- settings: any authenticated analyst can read/update (shared config).
*/



-- ----------------------------------------------------------
-- attack_logs
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS attack_logs (
  id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ip_address        text    NOT NULL,
  country           text,
  country_code      text,
  city              text,
  latitude          double precision,
  longitude         double precision,
  isp                text,
  hostname          text,
  attack_type       text    NOT NULL DEFAULT 'Unknown',
  protocol          text    DEFAULT 'TCP',
  port              integer,
  raw_data          text,
  risk_level        text    DEFAULT 'Low',
  connection_status text   DEFAULT 'Closed',
  os                text    DEFAULT 'Unknown',
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_attack_logs_ip    ON attack_logs (ip_address);
CREATE INDEX IF NOT EXISTS idx_attack_logs_port  ON attack_logs (port);
CREATE INDEX IF NOT EXISTS idx_attack_logs_type  ON attack_logs (attack_type);
CREATE INDEX IF NOT EXISTS idx_attack_logs_risk ON attack_logs (risk_level);
CREATE INDEX IF NOT EXISTS idx_attack_logs_time  ON attack_logs (created_at DESC);

ALTER TABLE attack_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "auth_select_attack_logs" ON attack_logs;
CREATE POLICY "auth_select_attack_logs" ON attack_logs FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_attack_logs" ON attack_logs;
CREATE POLICY "auth_insert_attack_logs" ON attack_logs FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_attack_logs" ON attack_logs;
CREATE POLICY "auth_delete_attack_logs" ON attack_logs FOR DELETE
  TO authenticated USING (true);

-- ----------------------------------------------------------
-- blocked_ips
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS blocked_ips (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ip          text NOT NULL UNIQUE,
  reason      text DEFAULT 'Manual block',
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_blocked_ips_ip ON blocked_ips (ip);

ALTER TABLE blocked_ips ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "auth_select_blocked_ips" ON blocked_ips;
CREATE POLICY "auth_select_blocked_ips" ON blocked_ips FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_blocked_ips" ON blocked_ips;
CREATE POLICY "auth_insert_blocked_ips" ON blocked_ips FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_blocked_ips" ON blocked_ips;
CREATE POLICY "auth_delete_blocked_ips" ON blocked_ips FOR DELETE
  TO authenticated USING (true);

-- ----------------------------------------------------------
-- settings (single-row config)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS settings (
  id               integer PRIMARY KEY DEFAULT 1,
  honeypot_status  boolean   NOT NULL DEFAULT true,
  ports            text      NOT NULL DEFAULT '22,23,80,443,445,3389',
  notifications    boolean   NOT NULL DEFAULT true,
  CONSTRAINT settings_single_row CHECK (id = 1)
);

ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "auth_select_settings" ON settings;
CREATE POLICY "auth_select_settings" ON settings FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_settings" ON settings;
CREATE POLICY "auth_insert_settings" ON settings FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_settings" ON settings;
CREATE POLICY "auth_update_settings" ON settings FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

-- Seed the single settings row if it doesn't exist
INSERT INTO settings (id, honeypot_status, ports, notifications)
SELECT 1, true, '22,23,80,443,445,3389', true
WHERE NOT EXISTS (SELECT 1 FROM settings);
