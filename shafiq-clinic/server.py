#!/usr/bin/env python3
"""
Shafiq Medical Center & Dental Clinic - website + clinic software backend.

Sirf Python standard library. Koi package install nahi karna.
Chalana:  python3 server.py     (Windows: python server.py)
Website:  http://localhost:8000
Admin:    http://localhost:8000/admin

Data clinic.db (SQLite) mein store hota hai, pehli dafa khud ban jata hai.
Online booking / registration ka data isi database mein save hota hai aur
admin panel mein nazar aata hai.

Live (internet) par: HOST=127.0.0.1 rakhein, nginx reverse proxy + HTTPS
lagayein, aur OWNER_PASSWORD / RECEPTION_PASSWORD environment variables se
mazboot passwords set karein.
"""
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import string
import tempfile
import threading
import time
from datetime import date, datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

# ---------------- settings (yahan se badlein) ----------------
HOST = os.environ.get("HOST", "0.0.0.0")
PORT = int(os.environ.get("PORT", "8000"))
SESSIONS = {
    "morning": "Morning (9 AM - 1 PM)",
    "evening": "Evening (1 PM - 6 PM)",
}
CLOSED_WEEKDAY = 4          # Monday=0 ... Friday=4 (clinic band)
MAX_PER_SESSION = 6         # ek staff member, ek session, kitne patients
MAX_DAYS_AHEAD = 60         # online booking kitne din aage tak
STAFF = ["Dr. Eshant Singh", "Najeebullah"]   # auto-assign inhi mein hota hai
TOKEN_DAYS = 7

BASE = Path(__file__).resolve().parent
PUBLIC = BASE / "public"
DB_PATH = Path(os.environ.get("CLINIC_DB", BASE / "clinic.db"))

DEFAULT_SERVICES = [
    ("Routine checkup", "General Dentistry"),
    ("Teeth cleaning", "General Dentistry"),
    ("Tooth filling", "General Dentistry"),
    ("Root canal treatment", "General Dentistry"),
    ("Tooth extraction", "General Dentistry"),
    ("Digital X-ray", "General Dentistry"),
    ("Dental implant", "Implants & Prosthetics"),
    ("Dentures", "Implants & Prosthetics"),
    ("Braces", "Orthodontics"),
    ("Teeth whitening", "Cosmetic Dentistry"),
    ("Veneers and bonding", "Cosmetic Dentistry"),
    ("Children's dentistry", "Kids Dentistry"),
]

# ---------------- database ----------------
_lock = threading.Lock()


def db():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 200_000)
    return salt, digest.hex()


def verify_password(password, salt, expected):
    _, digest = hash_password(password, salt)
    return hmac.compare_digest(digest, expected)


def init_db():
    with _lock, db() as conn:
        conn.executescript("""
        CREATE TABLE IF NOT EXISTS users(
            id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL,
            full_name TEXT NOT NULL, role TEXT NOT NULL,
            salt TEXT NOT NULL, password_hash TEXT NOT NULL,
            must_change INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS sessions(
            token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
            expires_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS services(
            id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
            rate INTEGER, active INTEGER NOT NULL DEFAULT 1);
        CREATE TABLE IF NOT EXISTS patients(
            id INTEGER PRIMARY KEY, name TEXT NOT NULL, age INTEGER, gender TEXT,
            area TEXT, whatsapp TEXT NOT NULL, notes TEXT DEFAULT '',
            created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS appointments(
            id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL,
            patient_id INTEGER NOT NULL REFERENCES patients(id),
            service_id INTEGER REFERENCES services(id), service_name TEXT NOT NULL,
            date TEXT NOT NULL, session TEXT NOT NULL, staff_name TEXT,
            status TEXT NOT NULL DEFAULT 'booked', source TEXT NOT NULL DEFAULT 'online',
            notes TEXT DEFAULT '', created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS bills(
            id INTEGER PRIMARY KEY, patient_id INTEGER NOT NULL REFERENCES patients(id),
            appointment_id INTEGER REFERENCES appointments(id),
            service_name TEXT NOT NULL, visit_date TEXT NOT NULL,
            amount INTEGER NOT NULL DEFAULT 0, paid INTEGER NOT NULL DEFAULT 0,
            method TEXT NOT NULL DEFAULT 'cash', staff_name TEXT DEFAULT '',
            notes TEXT DEFAULT '', created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS messages(
            id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT DEFAULT '',
            message TEXT NOT NULL, is_read INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL);
        """)
        # default accounts (sirf pehli dafa). Passwords environment se lein,
        # warna README walay default, aur must_change=1 taake warning mile.
        for username, full_name, role, env_key, fallback in (
            ("owner", "Clinic Owner", "owner", "OWNER_PASSWORD", "owner123"),
            ("reception", "Reception", "reception", "RECEPTION_PASSWORD", "reception123"),
        ):
            if not conn.execute("SELECT 1 FROM users WHERE username=?", (username,)).fetchone():
                password = os.environ.get(env_key) or fallback
                salt, digest = hash_password(password)
                conn.execute(
                    "INSERT INTO users(username,full_name,role,salt,password_hash,must_change)"
                    " VALUES(?,?,?,?,?,?)",
                    (username, full_name, role, salt, digest,
                     0 if os.environ.get(env_key) else 1))
        if not conn.execute("SELECT 1 FROM services LIMIT 1").fetchone():
            conn.executemany("INSERT INTO services(name,category) VALUES(?,?)", DEFAULT_SERVICES)


def now_iso():
    return datetime.now().isoformat(timespec="seconds")


# ---------------- helpers ----------------
class ApiError(Exception):
    def __init__(self, status, message):
        self.status, self.message = status, message


def clean(value, max_len=200):
    return str(value or "").strip()[:max_len]


def digits(value):
    return re.sub(r"\D", "", str(value or ""))


def valid_phone(value):
    d = digits(value)
    return 10 <= len(d) <= 13


def parse_date(value):
    try:
        return datetime.strptime(str(value), "%Y-%m-%d").date()
    except (ValueError, TypeError):
        raise ApiError(400, "Please choose a valid date.")


def check_booking_day(day, allow_past=False):
    today = date.today()
    if not allow_past and day < today:
        raise ApiError(400, "That day has already passed. Please choose another day.")
    if day > today + timedelta(days=MAX_DAYS_AHEAD):
        raise ApiError(400, f"Bookings open {MAX_DAYS_AHEAD} days ahead. Please choose an earlier day.")
    if day.weekday() == CLOSED_WEEKDAY:
        raise ApiError(400, "The clinic is closed on Fridays. Please choose another day.")


def session_state(conn, day, session):
    if day.weekday() == CLOSED_WEEKDAY or day < date.today() \
            or day > date.today() + timedelta(days=MAX_DAYS_AHEAD):
        return "closed"
    count = conn.execute(
        "SELECT COUNT(*) c FROM appointments WHERE date=? AND session=? AND status='booked'",
        (day.isoformat(), session)).fetchone()["c"]
    return "full" if count >= MAX_PER_SESSION * len(STAFF) else "open"


def assign_staff(conn, day, session):
    loads = {name: 0 for name in STAFF}
    for row in conn.execute(
            "SELECT staff_name, COUNT(*) c FROM appointments"
            " WHERE date=? AND session=? AND status='booked' GROUP BY staff_name",
            (day.isoformat(), session)):
        if row["staff_name"] in loads:
            loads[row["staff_name"]] = row["c"]
    return min(STAFF, key=lambda n: loads[n])


def make_code(conn, day):
    for _ in range(50):
        suffix = "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(4))
        code = f"SMC-{day.strftime('%y%m%d')}-{suffix}"
        if not conn.execute("SELECT 1 FROM appointments WHERE code=?", (code,)).fetchone():
            return code
    raise ApiError(500, "Could not create a booking ID. Please try again.")


def patient_fields(body, require_all=True):
    name = clean(body.get("name"), 80)
    area = clean(body.get("area"), 80)
    gender = clean(body.get("gender"), 20)
    whatsapp = clean(body.get("whatsapp"), 20)
    notes = clean(body.get("notes"), 1000)
    try:
        age = int(body.get("age"))
    except (TypeError, ValueError):
        age = None
    if require_all:
        if not name:
            raise ApiError(400, "Please enter the patient name.")
        if age is None or not 0 <= age <= 120:
            raise ApiError(400, "Please enter a valid age.")
        if gender not in ("Male", "Female", "Other"):
            raise ApiError(400, "Please select gender.")
        if not area:
            raise ApiError(400, "Please enter your area.")
        if not valid_phone(whatsapp):
            raise ApiError(400, "Please enter a valid WhatsApp number.")
    return {"name": name, "age": age, "gender": gender, "area": area,
            "whatsapp": whatsapp, "notes": notes}


def upsert_patient(conn, fields):
    """Same WhatsApp number + same name = wohi patient, naya record nahi."""
    row = conn.execute(
        "SELECT * FROM patients WHERE whatsapp=? AND lower(name)=lower(?)",
        (fields["whatsapp"], fields["name"])).fetchone()
    if row:
        conn.execute("UPDATE patients SET age=?,gender=?,area=? WHERE id=?",
                     (fields["age"], fields["gender"], fields["area"], row["id"]))
        return row["id"]
    cur = conn.execute(
        "INSERT INTO patients(name,age,gender,area,whatsapp,notes,created_at)"
        " VALUES(?,?,?,?,?,?,?)",
        (fields["name"], fields["age"], fields["gender"], fields["area"],
         fields["whatsapp"], fields["notes"], now_iso()))
    return cur.lastrowid


def appt_dict(row):
    d = dict(row)
    d["session_label"] = SESSIONS.get(d["session"], d["session"])
    return d


APPT_SELECT = """
SELECT a.id, a.code, a.patient_id, a.service_id, a.service_name, a.date, a.session,
       a.staff_name, a.status, a.source, a.notes, a.created_at,
       p.name AS patient_name, p.age, p.gender, p.area, p.whatsapp
FROM appointments a JOIN patients p ON p.id = a.patient_id
"""

BILL_SELECT = """
SELECT b.*, p.name AS patient_name FROM bills b JOIN patients p ON p.id = b.patient_id
"""


def create_appointment(conn, body, source):
    fields = patient_fields(body)
    day = parse_date(body.get("date"))
    check_booking_day(day, allow_past=(source == "admin"))
    session = clean(body.get("session"), 20)
    if session not in SESSIONS:
        raise ApiError(400, "Please choose Morning or Evening.")
    if session_state(conn, day, session) == "full":
        raise ApiError(409, "That session is fully booked. Please choose another session or day.")
    try:
        service_id = int(body.get("service_id"))
    except (TypeError, ValueError):
        raise ApiError(400, "Please select a service.")
    service = conn.execute("SELECT * FROM services WHERE id=? AND active=1",
                           (service_id,)).fetchone()
    if not service:
        raise ApiError(400, "Please select a service.")
    patient_id = upsert_patient(conn, fields)
    code = make_code(conn, day)
    cur = conn.execute(
        "INSERT INTO appointments(code,patient_id,service_id,service_name,date,session,"
        "staff_name,status,source,notes,created_at) VALUES(?,?,?,?,?,?,?,'booked',?,?,?)",
        (code, patient_id, service_id, service["name"], day.isoformat(), session,
         assign_staff(conn, day, session), source, clean(body.get("notes"), 500), now_iso()))
    row = conn.execute(APPT_SELECT + " WHERE a.id=?", (cur.lastrowid,)).fetchone()
    return appt_dict(row)


def money_value(body, key):
    try:
        value = int(float(body.get(key) or 0))
    except (TypeError, ValueError):
        raise ApiError(400, "Please enter a valid amount.")
    if value < 0 or value > 10_000_000:
        raise ApiError(400, "Please enter a valid amount.")
    return value


# ---------------- rate limiting ----------------
_hits = {}
_hits_lock = threading.Lock()


def rate_limit(key, limit, window_seconds):
    now = time.time()
    with _hits_lock:
        hits = [t for t in _hits.get(key, []) if now - t < window_seconds]
        if len(hits) >= limit:
            raise ApiError(429, "Too many attempts. Please wait a few minutes and try again.")
        hits.append(now)
        _hits[key] = hits


# ---------------- HTTP handler ----------------
class Handler(BaseHTTPRequestHandler):
    server_version = "ClinicServer/1.0"

    def log_message(self, fmt, *args):  # console saaf rakhein
        pass

    # ----- plumbing -----
    def send_bytes(self, status, data, content_type, extra=None):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("Referrer-Policy", "same-origin")
        self.send_header("Content-Security-Policy",
                         "default-src 'self'; img-src 'self' data: blob:; "
                         "style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; "
                         "frame-src https://www.google.com https://maps.google.com")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def send_json(self, status, obj):
        self.send_bytes(status, json.dumps(obj).encode(), "application/json; charset=utf-8",
                        {"Cache-Control": "no-store"})

    def read_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length > 64 * 1024:
            raise ApiError(413, "Request too large.")
        raw = self.rfile.read(length) if length else b"{}"
        try:
            data = json.loads(raw or b"{}")
        except json.JSONDecodeError:
            raise ApiError(400, "Invalid request.")
        return data if isinstance(data, dict) else {}

    def current_user(self, conn):
        auth = self.headers.get("Authorization") or ""
        if not auth.startswith("Bearer "):
            return None
        token_hash = hashlib.sha256(auth[7:].encode()).hexdigest()
        row = conn.execute(
            "SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id"
            " WHERE s.token_hash=? AND s.expires_at>?",
            (token_hash, now_iso())).fetchone()
        return row

    def require_user(self, conn, owner_only=False):
        user = self.current_user(conn)
        if not user:
            raise ApiError(401, "Please login again.")
        if owner_only and user["role"] != "owner":
            raise ApiError(403, "Only the clinic owner can do this.")
        return user

    # ----- routing -----
    def do_GET(self):
        self.route()

    def do_POST(self):
        self.route()

    def do_PATCH(self):
        self.route()

    def do_PUT(self):
        self.route()

    def do_HEAD(self):
        self.route()

    def route(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        query = {k: v[0] for k, v in parse_qs(parsed.query).items()}
        try:
            if path.startswith("/api/"):
                self.api(path[5:].strip("/"), query)
            elif self.command in ("GET", "HEAD"):
                self.static(path)
            else:
                raise ApiError(404, "Not found.")
        except ApiError as e:
            self.send_json(e.status, {"error": e.message})
        except BrokenPipeError:
            pass
        except Exception:
            self.send_json(500, {"error": "Something went wrong. Please try again."})

    def static(self, path):
        if path in ("/", "/index.html"):
            target = PUBLIC / "index.html"
        elif path in ("/admin", "/admin.html"):
            target = PUBLIC / "admin.html"
        else:
            target = (PUBLIC / path.lstrip("/")).resolve()
            if PUBLIC.resolve() not in target.parents and target != PUBLIC.resolve():
                raise ApiError(404, "Not found.")
        if not target.is_file():
            raise ApiError(404, "Not found.")
        content_type = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        if content_type.startswith("text/") or content_type == "application/javascript":
            content_type += "; charset=utf-8"
        self.send_bytes(200, target.read_bytes(), content_type)

    # ----- API -----
    def api(self, route, query):
        method = self.command
        parts = route.split("/") if route else []
        body = self.read_json() if method in ("POST", "PATCH", "PUT") else {}
        ip = self.client_address[0]

        with _lock, db() as conn:
            # ---- public ----
            if route == "services" and method == "GET":
                rows = conn.execute("SELECT * FROM services ORDER BY category, name").fetchall()
                return self.send_json(200, [dict(r) for r in rows])

            if route == "availability" and method == "GET":
                day = parse_date(query.get("date"))
                return self.send_json(200, {k: session_state(conn, day, k) for k in SESSIONS})

            if route == "book" and method == "POST":
                rate_limit(f"book:{ip}", 20, 3600)
                return self.send_json(201, create_appointment(conn, body, "online"))

            if route == "booking" and method == "GET":
                code = clean(query.get("code"), 30).upper()
                whatsapp = digits(query.get("whatsapp"))
                row = conn.execute(APPT_SELECT + " WHERE upper(a.code)=?", (code,)).fetchone()
                if not row or digits(row["whatsapp"]) != whatsapp:
                    raise ApiError(404, "Booking not found. Please check the ID and WhatsApp number.")
                return self.send_json(200, appt_dict(row))

            if route == "contact" and method == "POST":
                rate_limit(f"contact:{ip}", 20, 3600)
                name, message = clean(body.get("name"), 80), clean(body.get("message"), 1000)
                if not name or not message:
                    raise ApiError(400, "Please enter your name and message.")
                conn.execute("INSERT INTO messages(name,phone,message,created_at) VALUES(?,?,?,?)",
                             (name, clean(body.get("phone"), 20), message, now_iso()))
                return self.send_json(201, {"ok": True})

            # ---- auth ----
            if route == "login" and method == "POST":
                username = clean(body.get("username"), 40).lower()
                rate_limit(f"login:{ip}:{username}", 10, 600)
                user = conn.execute("SELECT * FROM users WHERE username=?", (username,)).fetchone()
                if not user or not verify_password(str(body.get("password") or ""),
                                                   user["salt"], user["password_hash"]):
                    raise ApiError(401, "Wrong username or password.")
                token = secrets.token_urlsafe(32)
                conn.execute("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
                             (hashlib.sha256(token.encode()).hexdigest(), user["id"],
                              (datetime.now() + timedelta(days=TOKEN_DAYS)).isoformat(timespec="seconds")))
                return self.send_json(200, {"token": token, "must_change_password": bool(user["must_change"])})

            if route == "logout" and method == "POST":
                auth = self.headers.get("Authorization") or ""
                if auth.startswith("Bearer "):
                    conn.execute("DELETE FROM sessions WHERE token_hash=?",
                                 (hashlib.sha256(auth[7:].encode()).hexdigest(),))
                return self.send_json(200, {"ok": True})

            # ---- admin (login lazmi) ----
            user = self.require_user(conn)

            if route == "me" and method == "GET":
                return self.send_json(200, {"username": user["username"],
                                            "full_name": user["full_name"], "role": user["role"],
                                            "must_change_password": bool(user["must_change"])})

            if route == "change-password" and method == "POST":
                if not verify_password(str(body.get("current") or ""), user["salt"], user["password_hash"]):
                    raise ApiError(400, "Current password is wrong.")
                new = str(body.get("new") or "")
                if len(new) < 8:
                    raise ApiError(400, "New password must be at least 8 characters.")
                salt, digest = hash_password(new)
                conn.execute("UPDATE users SET salt=?,password_hash=?,must_change=0 WHERE id=?",
                             (salt, digest, user["id"]))
                auth = self.headers.get("Authorization") or ""
                keep = hashlib.sha256(auth[7:].encode()).hexdigest() if auth.startswith("Bearer ") else ""
                conn.execute("DELETE FROM sessions WHERE user_id=? AND token_hash<>?", (user["id"], keep))
                return self.send_json(200, {"ok": True})

            if route == "dashboard" and method == "GET":
                today = date.today().isoformat()
                month = today[:7]
                one = lambda sql, p=(): conn.execute(sql, p).fetchone()[0]
                return self.send_json(200, {
                    "today_appointments": one("SELECT COUNT(*) FROM appointments WHERE date=? AND status='booked'", (today,)),
                    "today_online": one("SELECT COUNT(*) FROM appointments WHERE date=? AND source='online'", (today,)),
                    "total_patients": one("SELECT COUNT(*) FROM patients"),
                    "month_collected": one("SELECT COALESCE(SUM(paid),0) FROM bills WHERE substr(visit_date,1,7)=?", (month,)),
                    "pending_balance": one("SELECT COALESCE(SUM(amount-paid),0) FROM bills"),
                    "unread_messages": one("SELECT COUNT(*) FROM messages WHERE is_read=0"),
                })

            if route == "appointments" and method == "GET":
                sql, params = APPT_SELECT + " WHERE 1=1", []
                if query.get("date"):
                    sql += " AND a.date=?"; params.append(query["date"])
                if query.get("status"):
                    sql += " AND a.status=?"; params.append(query["status"])
                rows = conn.execute(sql + " ORDER BY a.date, a.session, a.id", params).fetchall()
                return self.send_json(200, [appt_dict(r) for r in rows])

            if route == "appointments" and method == "POST":
                return self.send_json(201, create_appointment(conn, body, "admin"))

            if len(parts) == 2 and parts[0] == "appointments" and method == "PATCH":
                appt_id = int(parts[1]) if parts[1].isdigit() else -1
                row = conn.execute(APPT_SELECT + " WHERE a.id=?", (appt_id,)).fetchone()
                if not row:
                    raise ApiError(404, "Appointment not found.")
                if "status" in body:
                    status = clean(body["status"], 20)
                    if status not in ("booked", "completed", "cancelled"):
                        raise ApiError(400, "Invalid status.")
                    conn.execute("UPDATE appointments SET status=? WHERE id=?", (status, appt_id))
                if "date" in body or "session" in body:
                    day = parse_date(body.get("date") or row["date"])
                    check_booking_day(day)
                    session = clean(body.get("session") or row["session"], 20)
                    if session not in SESSIONS:
                        raise ApiError(400, "Please choose Morning or Evening.")
                    conn.execute("UPDATE appointments SET date=?,session=?,staff_name=? WHERE id=?",
                                 (day.isoformat(), session, assign_staff(conn, day, session), appt_id))
                row = conn.execute(APPT_SELECT + " WHERE a.id=?", (appt_id,)).fetchone()
                return self.send_json(200, appt_dict(row))

            if route == "patients" and method == "GET":
                q = clean(query.get("q"), 80)
                if q:
                    like = f"%{q}%"
                    rows = conn.execute(
                        "SELECT * FROM patients WHERE name LIKE ? OR whatsapp LIKE ? OR area LIKE ?"
                        " ORDER BY name LIMIT 200", (like, like, like)).fetchall()
                else:
                    rows = conn.execute("SELECT * FROM patients ORDER BY name LIMIT 500").fetchall()
                return self.send_json(200, [dict(r) for r in rows])

            if route == "patients" and method == "POST":
                fields = patient_fields(body)
                patient_id = upsert_patient(conn, fields)
                if fields["notes"]:
                    conn.execute("UPDATE patients SET notes=? WHERE id=?", (fields["notes"], patient_id))
                row = conn.execute("SELECT * FROM patients WHERE id=?", (patient_id,)).fetchone()
                return self.send_json(201, dict(row))

            if len(parts) == 2 and parts[0] == "patients" and method in ("GET", "PUT"):
                patient_id = int(parts[1]) if parts[1].isdigit() else -1
                if method == "PUT":
                    fields = patient_fields(body)
                    conn.execute("UPDATE patients SET name=?,age=?,gender=?,area=?,whatsapp=?,notes=? WHERE id=?",
                                 (fields["name"], fields["age"], fields["gender"], fields["area"],
                                  fields["whatsapp"], fields["notes"], patient_id))
                row = conn.execute("SELECT * FROM patients WHERE id=?", (patient_id,)).fetchone()
                if not row:
                    raise ApiError(404, "Patient not found.")
                result = dict(row)
                result["appointments"] = [appt_dict(r) for r in conn.execute(
                    APPT_SELECT + " WHERE a.patient_id=? ORDER BY a.date DESC", (patient_id,))]
                result["bills"] = [dict(r) for r in conn.execute(
                    BILL_SELECT + " WHERE b.patient_id=? ORDER BY b.visit_date DESC", (patient_id,))]
                return self.send_json(200, result)

            if route == "bills" and method == "GET":
                sql, params = BILL_SELECT + " WHERE 1=1", []
                if query.get("from"):
                    sql += " AND b.visit_date>=?"; params.append(query["from"])
                if query.get("to"):
                    sql += " AND b.visit_date<=?"; params.append(query["to"])
                rows = conn.execute(sql + " ORDER BY b.visit_date DESC, b.id DESC", params).fetchall()
                return self.send_json(200, [dict(r) for r in rows])

            if route == "bills" and method == "POST":
                try:
                    patient_id = int(body.get("patient_id"))
                except (TypeError, ValueError):
                    raise ApiError(400, "Please select a patient.")
                if not conn.execute("SELECT 1 FROM patients WHERE id=?", (patient_id,)).fetchone():
                    raise ApiError(400, "Please select a patient.")
                service_name = clean(body.get("service_name"), 120)
                if not service_name:
                    raise ApiError(400, "Please select a service.")
                visit_date = parse_date(body.get("visit_date")).isoformat()
                amount, paid = money_value(body, "amount"), money_value(body, "paid")
                method_pay = clean(body.get("method"), 20) or "cash"
                if method_pay not in ("cash", "easypaisa", "jazzcash", "bank", "pending"):
                    raise ApiError(400, "Invalid payment method.")
                try:
                    appointment_id = int(body["appointment_id"]) if body.get("appointment_id") else None
                except (TypeError, ValueError):
                    appointment_id = None
                cur = conn.execute(
                    "INSERT INTO bills(patient_id,appointment_id,service_name,visit_date,amount,paid,"
                    "method,staff_name,notes,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
                    (patient_id, appointment_id, service_name, visit_date, amount, paid,
                     method_pay, clean(body.get("staff_name"), 80),
                     clean(body.get("notes"), 500), now_iso()))
                row = conn.execute(BILL_SELECT + " WHERE b.id=?", (cur.lastrowid,)).fetchone()
                return self.send_json(201, dict(row))

            if len(parts) == 2 and parts[0] == "bills" and method == "PATCH":
                bill_id = int(parts[1]) if parts[1].isdigit() else -1
                if not conn.execute("SELECT 1 FROM bills WHERE id=?", (bill_id,)).fetchone():
                    raise ApiError(404, "Bill not found.")
                method_pay = clean(body.get("method"), 20) or "cash"
                if method_pay not in ("cash", "easypaisa", "jazzcash", "bank", "pending"):
                    raise ApiError(400, "Invalid payment method.")
                conn.execute("UPDATE bills SET amount=?,paid=?,method=?,notes=? WHERE id=?",
                             (money_value(body, "amount"), money_value(body, "paid"),
                              method_pay, clean(body.get("notes"), 500), bill_id))
                row = conn.execute(BILL_SELECT + " WHERE b.id=?", (bill_id,)).fetchone()
                return self.send_json(200, dict(row))

            if route == "services" and method == "POST":
                self.require_user(conn, owner_only=True)
                name, category = clean(body.get("name"), 120), clean(body.get("category"), 80)
                if not name or not category:
                    raise ApiError(400, "Please enter service name and category.")
                rate = money_value(body, "rate") if str(body.get("rate") or "").strip() else None
                cur = conn.execute("INSERT INTO services(name,category,rate) VALUES(?,?,?)",
                                   (name, category, rate))
                row = conn.execute("SELECT * FROM services WHERE id=?", (cur.lastrowid,)).fetchone()
                return self.send_json(201, dict(row))

            if len(parts) == 2 and parts[0] == "services" and method == "PATCH":
                self.require_user(conn, owner_only=True)
                service_id = int(parts[1]) if parts[1].isdigit() else -1
                if not conn.execute("SELECT 1 FROM services WHERE id=?", (service_id,)).fetchone():
                    raise ApiError(404, "Service not found.")
                if "rate" in body:
                    rate = None if str(body["rate"]).strip() == "" else money_value(body, "rate")
                    conn.execute("UPDATE services SET rate=? WHERE id=?", (rate, service_id))
                if "active" in body:
                    conn.execute("UPDATE services SET active=? WHERE id=?",
                                 (1 if body["active"] else 0, service_id))
                row = conn.execute("SELECT * FROM services WHERE id=?", (service_id,)).fetchone()
                return self.send_json(200, dict(row))

            if route == "reports" and method == "GET":
                self.require_user(conn, owner_only=True)
                month = clean(query.get("month"), 7)
                if not re.fullmatch(r"\d{4}-\d{2}", month):
                    raise ApiError(400, "Please choose a month.")
                one = lambda sql, p=(month,): conn.execute(sql, p).fetchone()[0]
                return self.send_json(200, {
                    "billed": one("SELECT COALESCE(SUM(amount),0) FROM bills WHERE substr(visit_date,1,7)=?"),
                    "collected": one("SELECT COALESCE(SUM(paid),0) FROM bills WHERE substr(visit_date,1,7)=?"),
                    "visits": one("SELECT COUNT(*) FROM bills WHERE substr(visit_date,1,7)=?"),
                    "new_patients": one("SELECT COUNT(*) FROM patients WHERE substr(created_at,1,7)=?"),
                    "by_method": [dict(r) for r in conn.execute(
                        "SELECT method, SUM(paid) total FROM bills WHERE substr(visit_date,1,7)=?"
                        " GROUP BY method ORDER BY total DESC", (month,))],
                    "top_services": [dict(r) for r in conn.execute(
                        "SELECT service_name, COUNT(*) count FROM bills WHERE substr(visit_date,1,7)=?"
                        " GROUP BY service_name ORDER BY count DESC LIMIT 10", (month,))],
                    "appt_status": [dict(r) for r in conn.execute(
                        "SELECT status, COUNT(*) count FROM appointments WHERE substr(date,1,7)=?"
                        " GROUP BY status", (month,))],
                })

            if route == "messages" and method == "GET":
                rows = conn.execute("SELECT * FROM messages ORDER BY id DESC LIMIT 200").fetchall()
                return self.send_json(200, [dict(r) for r in rows])

            if len(parts) == 2 and parts[0] == "messages" and method == "PATCH":
                message_id = int(parts[1]) if parts[1].isdigit() else -1
                conn.execute("UPDATE messages SET is_read=? WHERE id=?",
                             (1 if body.get("is_read") else 0, message_id))
                return self.send_json(200, {"ok": True})

            if route == "backup" and method == "GET":
                self.require_user(conn, owner_only=True)
                with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as tmp:
                    tmp_path = tmp.name
                try:
                    dest = sqlite3.connect(tmp_path)
                    conn.backup(dest)
                    dest.close()
                    data = Path(tmp_path).read_bytes()
                finally:
                    os.unlink(tmp_path)
                return self.send_bytes(200, data, "application/octet-stream",
                                       {"Content-Disposition":
                                        f'attachment; filename="clinic-backup-{date.today().isoformat()}.db"'})

            raise ApiError(404, "Not found.")


def main():
    init_db()
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Shafiq Medical Center server chal raha hai: http://localhost:{PORT}")
    print(f"Admin panel: http://localhost:{PORT}/admin")
    print("Band karne ke liye Ctrl+C dabayein.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer band ho gaya.")


if __name__ == "__main__":
    main()
