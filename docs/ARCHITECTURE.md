# HoneyWatch Documentation

## Architecture Overview

HoneyWatch is a full-stack honeypot threat intelligence platform with three components:

1. **Frontend** — React SPA (this project's `src/` directory) running on Vite
2. **Backend** — Flask REST API (`backend/app.py`) providing authentication, attack data, and settings
3. **Honeypot** — Python TCP socket server (`backend/honeypot.py`) that listens on configured ports and logs connections

All three share a single MySQL database (`database/schema.sql`).

## Data Flow

```
Attacker → TCP Honeypot (ports 22/23/80/443/445/3389)
                 ↓
           MySQL (attack_logs)
                 ↓
     Flask API ← reads ← MySQL
        ↓
   React Frontend (dashboard, charts, map)
```

## Frontend Demo Mode

The frontend ships with a built-in mock data layer (`src/lib/mockDb.ts`) that generates realistic attack data in the browser. This lets you explore the full UI without setting up the backend.

- **Without `VITE_API_URL`**: uses mock data (localStorage-backed, live feed simulated)
- **With `VITE_API_URL` set**: all API calls go to the Flask backend via Axios

## Authentication

- JWT-based with 24-hour expiry
- Passwords hashed with Werkzeug PBKDF2
- All routes except `/register` and `/login` require a valid JWT

## Honeypot Details

- Multi-threaded TCP listener (one thread per port)
- GeoIP enrichment via ip-api.com
- Attack classification by port and payload
- Risk levels: Critical, High, Medium, Low
- Configurable ports via the Settings page

## API Reference

See the main README for the full endpoint table.
