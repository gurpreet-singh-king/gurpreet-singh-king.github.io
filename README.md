# GSK — Gurpreet Singh Enterprise Portfolio & Platform

Official enterprise personal branding platform, backend database, and cybersecurity operations console of **Gurpreet Singh (GSK)**.

- **Title**: Cybersecurity Student | Aspiring Ethical Hacker | Data Analyst | AI Enthusiast | Technology Professional
- **Location**: Pakistan
- **Email**: technicalgsk001@gmail.com
- **Live Public URL**: [https://gurpreet-singh-king.github.io/](https://gurpreet-singh-king.github.io/)
- **Private Admin Portal**: [https://gurpreet-singh-king.github.io/admin.html](https://gurpreet-singh-king.github.io/admin.html)

---

## 🛡️ Enterprise Security & Backend Architecture

This project implements a production-grade relational database and security architecture with strict Row Level Security (RLS), Role-Based Access Control (RBAC), and immutable audit trails.

### Core Architecture Highlights
1. **PostgreSQL Relational Database**: 11 dedicated relational tables with foreign keys, constraints, and indexes.
2. **Supabase Authentication**: Private, encrypted authentication (Argon2 / BCrypt) with session tokens and inactivity timeouts.
3. **Zero Insecure Secrets**: Hardcoded PINs (`gsk2026`) and `localStorage` databases have been completely removed.
4. **Row Level Security (RLS)**: Public visitors have strict read-only access to published content. Public visitors can only submit contact messages (they cannot read or tamper with existing messages).
5. **Role-Based Access Control (RBAC)**:
   - `Super Admin`: Complete administrative control, role assignment, and audit log inspection.
   - `Editor`: Content management (projects, certifications, education, services).
   - `Visitor`: Public read-only access.
6. **Isolated Admin Operations Portal (`admin.html`)**: Fully separated from public code with `noindex, nofollow` headers and backend-enforced RBAC.
7. **Immutable Audit Logging**: Trigger-backed logging capturing `INSERT`, `UPDATE`, and `DELETE` across sensitive tables. Audit logs cannot be modified or deleted by any user.
8. **Disaster Recovery**: Automated Node.js backup suite (`scripts/backup_db.js`) and one-click JSON database export.

---

## 🗄️ Relational Database Schema (`supabase/`)

The database consists of 11 structured tables defined in `supabase/migrations/`:
- `profiles`: Core identity, title, bio, contact email, WhatsApp, and social links.
- `education`: Academic history and diplomas.
- `certifications`: 14 learning credentials & diplomas with status tracking (Verified vs. Ongoing).
- `experiences`: 3 core professional and laboratory learning tracks.
- `projects`: Showcase projects with categorized feature lists and publishing flags.
- `services`: 20 professional services with real-time status toggles.
- `testimonials`: Peer and client endorsements with moderation approval workflow.
- `contact_messages`: Inbound inquiries from public visitors (Write-only for public).
- `website_settings`: Key-value persistent site configuration.
- `admin_roles`: User role mapping (`super_admin` vs. `editor`) linked to `auth.users(id)`.
- `audit_logs`: Immutable security audit log table.

---

## 🚀 Setup & Deployment Guide for Owner

### Step 1: Create or Connect Supabase Project
1. Log in to [Supabase](https://supabase.com) and create a new project (e.g. `gsk-portfolio-db`).
2. Navigate to **Project Settings -> API** and copy:
   - **Project URL**
   - **anon public key**
3. Open `config.js` and paste your project URL and anon key:
   ```javascript
   window.GSK_CONFIG = {
     SUPABASE_URL: "https://your-project.supabase.co",
     SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
     // ...
   };
   ```

### Step 2: Apply Database Migrations
1. In your Supabase Dashboard, open the **SQL Editor**.
2. Open `supabase/schema_full.sql` from this repository and run it.
   - This sets up all 11 tables, triggers, and active RLS policies.
   - Seeds all verified profile details, 14 certifications, and 20 services.

### Step 3: Bootstrap First Super Admin
1. In Supabase Dashboard, navigate to **Authentication -> Users -> "Add User" -> "Create User"**.
2. Create your user with:
   - Email: `technicalgsk001@gmail.com`
   - Master Password: (A strong, unique 12+ character password).
   - Check **Auto Confirm User**.
3. In the SQL Editor, execute:
   ```sql
   SELECT public.bootstrap_super_admin('technicalgsk001@gmail.com');
   ```
4. In **Authentication -> Providers -> Email**, disable **"Enable Email Signup"** to permanently block unauthorized public registrations.

### Step 4: Log In to Admin Operations Console
1. Navigate to: `https://gurpreet-singh-king.github.io/admin.html`
2. Enter your credentials to manage all website data, review messages, and inspect audit logs.

---

## 🔒 Automated Security Testing

Run the included security audit script:
```bash
node scripts/security_audit.js
```
Checks verified:
- Zero hardcoded secrets / PINs.
- RLS coverage across all 11 tables.
- Public read/write permission boundaries.
- Frontend XSS sanitization.

---

## 💾 Backup and Disaster Recovery

### Option A: One-Click Admin Export
1. Log in to `admin.html`.
2. Go to **Backup & Recovery** tab.
3. Click **"Download Database JSON Backup"** for an immediate local snapshot.

### Option B: Automated Command Line Snapshot
```bash
export SUPABASE_URL="https://your-project.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="eyJhbGci..."
node scripts/backup_db.js
```
Snapshots are saved with SHA256 checksums in the `/backups` directory.
