"""
TCP Honeypot — listens on configured ports and logs every connection
directly to the Supabase database via its REST API.

Run separately from the frontend:
    python honeypot.py

Requirements:
    pip install requests

Configuration:
    Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment
    (or a .env file). The service role key bypasses RLS so the honeypot
    can insert attack logs without a user session.
"""
import os
import socket
import threading
import json
import urllib.request
from datetime import datetime, timezone

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_ANON_KEY", "")

GEO_API = "http://ip-api.com/json/{ip}?fields=status,country,city,lat,lon,isp,org,as,query"

PORT_ATTACK_MAP = {
    22: "SSH Attempt",
    23: "Telnet Attempt",
    80: "Web Probe",
    443: "Web Probe",
    445: "SMB Attempt",
    3389: "RDP Attempt",
}


def geo_lookup(ip: str) -> dict:
    if ip.startswith(("10.", "192.168.", "172.16.")) or ip == "127.0.0.1":
        return {}
    try:
        with urllib.request.urlopen(GEO_API.format(ip=ip), timeout=4) as resp:
            data = json.loads(resp.read().decode())
            if data.get("status") != "success":
                return {}
            return {
                "country": data.get("country", ""),
                "city": data.get("city", ""),
                "latitude": data.get("lat"),
                "longitude": data.get("lon"),
                "isp": data.get("isp", "") or data.get("org", ""),
            }
    except Exception:
        return {}


def classify(port: int, raw: bytes) -> tuple:
    text = raw.decode("utf-8", errors="ignore").lower()
    if b"ssh" in raw or "ssh" in text:
        return "SSH Attempt", "High"
    if port == 22:
        return "Brute Force", "Critical"
    if port == 23:
        return "Telnet Attempt", "High"
    if port in (80, 443):
        return "Web Probe", "Medium"
    if port == 445:
        return "SMB Attempt", "Critical"
    if port == 3389:
        return "RDP Attempt", "Critical"
    return "Unknown", "Low"


def insert_attack(record: dict):
    """Insert an attack log into Supabase via the REST API."""
    url = f"{SUPABASE_URL}/rest/v1/attack_logs"
    headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
    }
    payload = json.dumps(record).encode("utf-8")
    req = urllib.request.Request(url, data=payload, headers=headers, method="POST")
    try:
        urllib.request.urlopen(req, timeout=5)
    except Exception as exc:
        print(f"[honeypot] failed to insert attack: {exc}")


def get_settings() -> dict:
    """Read honeypot settings from Supabase."""
    url = f"{SUPABASE_URL}/rest/v1/settings?id=eq.1"
    headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
    }
    req = urllib.request.Request(url, headers=headers, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            rows = json.loads(resp.read().decode())
            if rows:
                return rows[0]
    except Exception:
        pass
    return {"honeypot_status": True, "ports": "22,23,80,443,445,3389"}


def handle_connection(conn: socket.socket, addr: tuple, port: int, protocol: str):
    ip, _ = addr
    try:
        conn.settimeout(5)
        raw = b""
        try:
            raw = conn.recv(2048)
        except socket.timeout:
            pass
        attack_type, risk = classify(port, raw)
        geo = geo_lookup(ip)
        record = {
            "ip_address": ip,
            "country": geo.get("country"),
            "city": geo.get("city"),
            "latitude": geo.get("latitude"),
            "longitude": geo.get("longitude"),
            "isp": geo.get("isp"),
            "hostname": ip,
            "attack_type": attack_type,
            "protocol": protocol,
            "port": port,
            "raw_data": raw.decode("utf-8", errors="replace")[:5000],
            "risk_level": risk,
            "connection_status": "Established" if raw else "Timeout",
            "os": "Unknown",
        }
        insert_attack(record)
        print(f"[honeypot] logged {ip}:{port} -> {attack_type} ({risk})")
    except Exception as exc:
        print(f"[honeypot] error handling {ip}:{port} — {exc}")
    finally:
        try:
            conn.close()
        except OSError:
            pass


def listen_on_port(port: int, protocol: str = "TCP"):
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    try:
        sock.bind(("0.0.0.0", port))
        sock.listen(50)
        print(f"[honeypot] listening on :{port} ({protocol})")
        while True:
            conn, addr = sock.accept()
            threading.Thread(target=handle_connection, args=(conn, addr, port, protocol), daemon=True).start()
    except OSError as exc:
        print(f"[honeypot] cannot bind port {port}: {exc}")


def main():
    if not SUPABASE_URL or not SUPABASE_KEY:
        print("[honeypot] ERROR: Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment.")
        return

    settings = get_settings()
    if not settings.get("honeypot_status", True):
        print("[honeypot] honeypot is disabled in settings. Exiting.")
        return

    ports_str = settings.get("ports", "22,23,80,443,445,3389")
    ports = [int(p.strip()) for p in ports_str.split(",") if p.strip().isdigit()]

    print(f"[honeypot] starting on ports: {ports}")
    for port in ports:
        t = threading.Thread(target=listen_on_port, args=(port,), daemon=True)
        t.start()

    try:
        while True:
            threading.Event().wait(3600)
    except KeyboardInterrupt:
        print("\n[honeypot] shutting down.")


if __name__ == "__main__":
    main()
