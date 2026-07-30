"""
HoneyWatch — Honeypot Attack Logger
Flask application factory and entry point.

This API reads from and writes to Supabase (PostgreSQL) via its REST API.
No MySQL, no SQLAlchemy, no localhost dependencies.
"""
import os
import json
import urllib.request
from datetime import datetime, timezone

from flask import Flask, jsonify, request
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("VITE_SUPABASE_ANON_KEY", "")


def _supabase_headers() -> dict:
    return {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
    }


def _supabase_get(path: str) -> list | dict:
    url = f"{SUPABASE_URL}/rest/v1/{path}"
    req = urllib.request.Request(url, headers=_supabase_headers(), method="GET")
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read().decode())


def _supabase_post(path: str, payload: dict) -> dict:
    url = f"{SUPABASE_URL}/rest/v1/{path}"
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=_supabase_headers(), method="POST")
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read().decode()) or {}


def _supabase_delete(path: str) -> None:
    url = f"{SUPABASE_URL}/rest/v1/{path}"
    req = urllib.request.Request(url, headers=_supabase_headers(), method="DELETE")
    urllib.request.urlopen(req, timeout=10)


def _supabase_upsert(path: str, payload: dict) -> dict:
    url = f"{SUPABASE_URL}/rest/v1/{path}"
    headers = _supabase_headers()
    headers["Prefer"] = "return=representation,resolution=merge-duplicates"
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read().decode()) or {}


def create_app():
    app = Flask(__name__)
    CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)

    # ------------------------------------------------------------------ routes
    @app.get("/api")
    def health():
        return jsonify(status="ok", service="HoneyWatch API")

    @app.get("/api/attacks")
    def list_attacks():
        country = request.args.get("country")
        attack_type = request.args.get("attack_type")
        risk = request.args.get("risk_level")
        port = request.args.get("port", type=int)
        path = "attack_logs?order=created_at.desc&limit=2000"
        if country:
            path += f"&country=eq.{country}"
        if attack_type:
            path += f"&attack_type=eq.{attack_type}"
        if risk:
            path += f"&risk_level=eq.{risk}"
        if port:
            path += f"&port=eq.{port}"
        return jsonify(_supabase_get(path))

    @app.delete("/api/attacks/<int:attack_id>")
    def delete_attack(attack_id):
        _supabase_delete(f"attack_logs?id=eq.{attack_id}")
        return jsonify(ok=True)

    @app.get("/api/block-ip")
    def list_blocked():
        return jsonify(_supabase_get("blocked_ips?order=created_at.desc"))

    @app.post("/api/block-ip")
    def block_ip():
        data = request.get_json(silent=True) or {}
        ip = (data.get("ip") or "").strip()
        reason = (data.get("reason") or "Manual block").strip()
        if not ip:
            return jsonify(error="IP required."), 400
        existing = _supabase_get(f"blocked_ips?ip=eq.{ip}")
        if existing:
            return jsonify(existing[0])
        row = _supabase_post("blocked_ips", {"ip": ip, "reason": reason})
        return jsonify(row), 201

    @app.delete("/api/block-ip")
    def unblock_ip():
        data = request.get_json(silent=True) or {}
        ip = (data.get("ip") or "").strip()
        if ip:
            _supabase_delete(f"blocked_ips?ip=eq.{ip}")
        return jsonify(ok=True)

    @app.get("/api/dashboard")
    def dashboard():
        now = datetime.now(timezone.utc)
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
        total = _supabase_get("attack_logs?select=id&limit=1")
        today = _supabase_get(f"attack_logs?select=id&created_at=gte.{today_start}&limit=1")
        unique = _supabase_get("attack_logs?select=ip_address")
        blocked = _supabase_get("blocked_ips?select=id&limit=1")
        settings = _get_settings_row()
        active = len(settings.get("ports", "22,23,80,443,445,3389").split(",")) if settings.get("honeypot_status") else 0
        return jsonify(
            totalAttacks=len(total) if isinstance(total, list) else 0,
            todayAttacks=len(today) if isinstance(today, list) else 0,
            uniqueIPs=len({r["ip_address"] for r in unique}) if isinstance(unique, list) else 0,
            blockedIPs=len(blocked) if isinstance(blocked, list) else 0,
            activeHoneypots=active,
        )

    @app.get("/api/statistics")
    def statistics():
        rows = _supabase_get("attack_logs?order=created_at.desc&limit=2000")
        if not isinstance(rows, list):
            rows = []

        def tally(attr):
            m = {}
            for r in rows:
                v = r.get(attr)
                if v is None:
                    continue
                k = str(v)
                m[k] = m.get(k, 0) + 1
            return [{"label": k, "count": v} for k, v in sorted(m.items(), key=lambda x: -x[1])]

        now = datetime.now(timezone.utc)
        buckets = [0] * 24
        for r in rows:
            created = r.get("created_at")
            if not created:
                continue
            dt = datetime.fromisoformat(created.replace("Z", "+00:00"))
            h = int((now - dt).total_seconds() // 3600)
            if 0 <= h < 24:
                buckets[23 - h] += 1
        timeline = [{"label": f"{(now.hour - 23 + i) % 24}h", "count": buckets[i]} for i in range(24)]

        return jsonify(
            timeline=timeline,
            attackTypes=tally("attack_type"),
            countries=tally("country"),
            ports=tally("port"),
            protocols=tally("protocol"),
            riskLevels=tally("risk_level"),
        )

    @app.get("/api/map")
    def map_data():
        rows = _supabase_get("attack_logs?latitude=not.is.null&order=created_at.desc&limit=1000")
        return jsonify(rows)

    @app.get("/api/settings")
    def get_settings():
        s = _get_settings_row()
        return jsonify(_settings_to_dict(s))

    @app.post("/api/settings")
    def save_settings():
        data = request.get_json(silent=True) or {}
        payload = {"id": 1}
        if "honeypot_status" in data:
            payload["honeypot_status"] = bool(data["honeypot_status"])
        if "ports" in data:
            payload["ports"] = ",".join(str(p) for p in data["ports"])
        if "notifications" in data:
            payload["notifications"] = bool(data["notifications"])
        row = _supabase_upsert("settings", payload)
        return jsonify(_settings_to_dict(row[0] if isinstance(row, list) and row else payload))

    return app


def _get_settings_row() -> dict:
    rows = _supabase_get("settings?id=eq.1")
    if isinstance(rows, list) and rows:
        return rows[0]
    return {"id": 1, "honeypot_status": True, "ports": "22,23,80,443,445,3389", "notifications": True}


def _settings_to_dict(s: dict) -> dict:
    ports_str = s.get("ports", "22,23,80,443,445,3389")
    return {
        "id": s.get("id", 1),
        "honeypot_status": s.get("honeypot_status", True),
        "ports": [int(p.strip()) for p in ports_str.split(",") if p.strip().isdigit()],
        "notifications": s.get("notifications", True),
    }


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)))
