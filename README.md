# HoneyWatch — Honeypot Attack Logger

A deception-based threat intelligence platform that lures, records, and visualizes malicious activity against your infrastructure in real time.

![stack](https://img.shields.io/badge/React-18-22d3ee) ![stack](https://img.shields.io/badge/Supabase-Postgres-22c55e) ![stack](https://img.shields.io/badge/Python-3-3776ab)

---

## Features

- **User Authentication** — register, login, logout, JWT (Supabase Auth), password hashing, forgot-password flow, profile page
- **Dashboard** — total attacks, today's attacks, unique IPs, blocked IPs, active honeypots, plus charts for timeline, attack types, countries, ports, protocols, and risk levels
- **TCP Honeypot** — Python socket server listening on ports 22, 23, 80, 443, 445, 3389 (configurable). Logs source IP, timestamp, port, protocol, GeoIP data, attack type, raw request, and risk level
- **Attack Logs** — search, sort, filter (country, type, date, risk, port), pagination, export (CSV / Excel / PDF), delete, block IP
- **Live Features** — auto-refresh every 5 seconds, live attack feed, notification dropdown
- **Attack Map** — Leaflet.js world map with geolocated attacker markers; click for IP, country, time, attack type
- **Admin Panel** — blocked IPs management, honeypot settings (ports, status, notifications)
- **Security** — Supabase Auth, password hashing, Row Level Security on all tables, input validation, CORS

---

## Tech Stack

| Layer      | Technology |
|------------|------------|
| Frontend   | React 18, Vite, TypeScript, Tailwind CSS, React Router, Chart.js, Framer Motion, Leaflet |
| Backend    | Supabase (PostgreSQL database + Auth) |
| Honeypot   | Python sockets (multi-threaded TCP listener), writes to Supabase via REST API |

---

## Project Structure

```
.
├── src/                    # React frontend
│   ├── components/          # Layout, charts, stat cards, logo
│   ├── context/            # Auth context (Supabase)
│   ├── lib/                # Supabase client, API layer, utilities
│   ├── pages/              # Dashboard, Attacks, Map, Blocked, Settings, Profile
│   │   └── auth/           # Login, Register, ForgotPassword
│   └── types/              # TypeScript types
├── backend/                 # Python honeypot
│   ├── honeypot.py         # TCP honeypot listener (writes to Supabase)
│   ├── requirements.txt
│   └── .env.example
├── database/
│   └── schema.sql          # Reference schema (tables are auto-created in Supabase)
├── docs/                    # Architecture documentation
└── README.md
```

---

## Installation — Step by Step

### Step 1: Frontend (React)

The frontend is already configured to connect to your Supabase project. The connection details are in the `.env` file.

```bash
npm install
npm run dev
```

This starts the app on `http://localhost:5173`. You can register an account and log in immediately — the database tables are already created.

### Step 2: Honeypot (optional — for capturing real attacks)

The honeypot is a standalone Python script that listens on TCP ports and logs every connection to your Supabase database.

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # add your Supabase URL + service role key
python honeypot.py
```

You need two values in `backend/.env`:
- `SUPABASE_URL` — your project URL (same as `VITE_SUPABASE_URL` in the frontend `.env`)
- `SUPABASE_SERVICE_ROLE_KEY` — the service role key (find it in your Supabase dashboard under Settings → API)

> **Note:** Binding to ports below 1024 requires root/admin privileges. Run `sudo python honeypot.py` on Linux, or change the monitored ports in the Settings page to unprivileged ports (e.g. 8022, 8080).

---

## How It All Connects

```
  Attacker
     |
     v
  TCP Honeypot (Python)  ──writes──>  Supabase Database (PostgreSQL)
                                            ^
                                             |
  React Frontend  ──reads/writes──>  Supabase Database + Auth
```

1. The **React frontend** talks directly to **Supabase** for authentication (login/register) and for reading/writing attack logs, blocked IPs, and settings.
2. The **Python honeypot** writes captured attacks directly to the same **Supabase** database via its REST API.
3. The frontend auto-refreshes every 5 seconds, so attacks captured by the honeypot appear on the dashboard in near real-time.

No Flask server or MySQL installation is needed — Supabase handles the database and authentication.

---

## Database Tables

All tables are created automatically in Supabase with Row Level Security enabled:

- **attack_logs** — id, ip_address, country, country_code, city, latitude, longitude, isp, hostname, attack_type, protocol, port, raw_data, risk_level, connection_status, os, created_at
- **blocked_ips** — id, ip, reason, created_at
- **settings** — id, honeypot_status, ports, notifications

User accounts are managed by Supabase Auth (built-in `auth.users` table).

---

## Deployment

### Frontend → Vercel

1. Push the repo to GitHub
2. Import the project in [Vercel](https://vercel.com)
3. Build command: `npm run build` · Output directory: `dist`
4. Add environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
5. Deploy

### Honeypot → Render / VPS

1. Deploy `backend/honeypot.py` as a background worker on [Render](https://render.com) or any VPS
2. Set environment variables: `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
3. Start command: `python honeypot.py`
4. Ensure the deployed host's firewall allows inbound traffic on your monitored ports

### Database → Supabase (already provisioned)

The Supabase project is already set up. Tables and security policies are applied. To view your data, open the Supabase dashboard and check the Table Editor.

---

## Honeypot Configuration

Change monitored ports from the **Settings** page in the UI. The honeypot reads the active ports on startup. Default ports: `22, 23, 80, 443, 445, 3389`.

---

## Security Notes

- User authentication via Supabase Auth (bcrypt password hashing)
- Row Level Security enabled on all database tables
- Only authenticated users can read or write data
- The honeypot uses the service role key (bypasses RLS) to insert attack logs
- Environment variables keep secrets out of source code

---

## License

MIT
