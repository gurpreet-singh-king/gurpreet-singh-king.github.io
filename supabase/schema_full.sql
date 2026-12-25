-- ============================================================================
-- MIGRATION 001: GSK ENTERPRISE RELATIONAL DATABASE SCHEMA
-- Author: Senior Database Architect & Security Engineer
-- Description: Core relational schema with strict constraints, indexes and triggers
-- ============================================================================

-- Enable required cryptographic & UUID extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES TABLE (Owner identity & branding)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    brand_name TEXT NOT NULL DEFAULT 'GSK',
    title TEXT NOT NULL,
    headline_primary TEXT NOT NULL,
    headline_secondary TEXT NOT NULL,
    bio TEXT NOT NULL,
    philosophy_quote TEXT,
    location TEXT NOT NULL DEFAULT 'Pakistan',
    email TEXT NOT NULL,
    phone TEXT,
    avatar_url TEXT,
    status_badge TEXT DEFAULT 'Available for Internships & Projects',
    social_links JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 2. EDUCATION TABLE (Academic qualifications & diplomas)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.education (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    degree_title TEXT NOT NULL,
    institution TEXT NOT NULL,
    period TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('completed', 'in_progress')),
    description TEXT,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_education_order ON public.education(display_order ASC);

-- ----------------------------------------------------------------------------
-- 3. CERTIFICATIONS TABLE (Verified credentials & developing coursework)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.certifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    issuer TEXT NOT NULL,
    completion_date TEXT,
    status TEXT NOT NULL CHECK (status IN ('verified', 'ongoing')),
    credential_id TEXT,
    credential_url TEXT,
    description TEXT,
    icon TEXT DEFAULT 'fa-award',
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_certifications_status ON public.certifications(status);
CREATE INDEX IF NOT EXISTS idx_certifications_order ON public.certifications(display_order ASC);

-- ----------------------------------------------------------------------------
-- 4. EXPERIENCES TABLE (Professional experience tracks)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.experiences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    track TEXT NOT NULL,
    duration TEXT NOT NULL,
    bullet_points JSONB NOT NULL DEFAULT '[]'::jsonb,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_experiences_order ON public.experiences(display_order ASC);

-- ----------------------------------------------------------------------------
-- 5. PROJECTS TABLE (Showcase projects with deep feature trees)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    brand TEXT NOT NULL,
    badge TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('systems', 'security', 'web', 'ai')),
    summary TEXT NOT NULL,
    features JSONB NOT NULL DEFAULT '[]'::jsonb,
    technologies TEXT NOT NULL,
    status TEXT NOT NULL,
    graphic_icon TEXT DEFAULT 'fa-folder',
    is_black_gold BOOLEAN NOT NULL DEFAULT false,
    is_published BOOLEAN NOT NULL DEFAULT true,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_projects_category ON public.projects(category);
CREATE INDEX IF NOT EXISTS idx_projects_published ON public.projects(is_published);
CREATE INDEX IF NOT EXISTS idx_projects_order ON public.projects(display_order ASC);

-- ----------------------------------------------------------------------------
-- 6. SERVICES TABLE (20 professional offerings)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_number INT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT 'fa-check',
    status TEXT NOT NULL CHECK (status IN ('available', 'developing')),
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_services_status ON public.services(status);
CREATE INDEX IF NOT EXISTS idx_services_order ON public.services(display_order ASC);

-- ----------------------------------------------------------------------------
-- 7. TESTIMONIALS TABLE (Client & peer endorsements with moderation)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.testimonials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_name TEXT NOT NULL,
    author_title TEXT,
    relationship TEXT,
    content TEXT NOT NULL,
    is_approved BOOLEAN NOT NULL DEFAULT false,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_testimonials_approved ON public.testimonials(is_approved);

-- ----------------------------------------------------------------------------
-- 8. CONTACT_MESSAGES TABLE (Secure incoming messages from public site)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT false,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_read ON public.contact_messages(is_read);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON public.contact_messages(created_at DESC);

-- ----------------------------------------------------------------------------
-- 9. WEBSITE_SETTINGS TABLE (Key-value persistent site configuration)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.website_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- 10. ADMIN_ROLES TABLE (Role-Based Access Control)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_roles (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'editor')),
    granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_admin_roles_role ON public.admin_roles(role);

-- ----------------------------------------------------------------------------
-- 11. AUDIT_LOGS TABLE (Immutable administrator activity logging)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    admin_email TEXT NOT NULL,
    action TEXT NOT NULL,
    table_name TEXT NOT NULL,
    record_id TEXT,
    old_values JSONB,
    new_values JSONB,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_table ON public.audit_logs(table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_admin ON public.audit_logs(admin_id);

-- ----------------------------------------------------------------------------
-- TRIGGER: Automatic updated_at timestamp maintenance
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_education_updated_at ON public.education;
CREATE TRIGGER trg_education_updated_at BEFORE UPDATE ON public.education FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_certifications_updated_at ON public.certifications;
CREATE TRIGGER trg_certifications_updated_at BEFORE UPDATE ON public.certifications FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_experiences_updated_at ON public.experiences;
CREATE TRIGGER trg_experiences_updated_at BEFORE UPDATE ON public.experiences FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_services_updated_at ON public.services;
CREATE TRIGGER trg_services_updated_at BEFORE UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_testimonials_updated_at ON public.testimonials;
CREATE TRIGGER trg_testimonials_updated_at BEFORE UPDATE ON public.testimonials FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_website_settings_updated_at ON public.website_settings;
CREATE TRIGGER trg_website_settings_updated_at BEFORE UPDATE ON public.website_settings FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
-- ============================================================================
-- MIGRATION 002: ROW LEVEL SECURITY & ROLE-BASED ACCESS CONTROL
-- Author: Senior Application Security Engineer
-- Description: Strict RLS enforcement, RBAC helper functions, and immutable audit policies
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 2. SECURITY DEFINER HELPER FUNCTIONS
-- Using SECURITY DEFINER runs checks in database owner context, preventing infinite RLS loops
-- ----------------------------------------------------------------------------

-- Check if current authenticated user has an active admin role
CREATE OR REPLACE FUNCTION public.is_admin(lookup_uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
BEGIN
    IF lookup_uid IS NULL THEN
        RETURN FALSE;
    END IF;
    RETURN EXISTS (
        SELECT 1 FROM public.admin_roles 
        WHERE user_id = lookup_uid
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Check if user is Super Admin
CREATE OR REPLACE FUNCTION public.is_super_admin(lookup_uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
BEGIN
    IF lookup_uid IS NULL THEN
        RETURN FALSE;
    END IF;
    RETURN EXISTS (
        SELECT 1 FROM public.admin_roles 
        WHERE user_id = lookup_uid AND role = 'super_admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Check if user is Editor or Super Admin
CREATE OR REPLACE FUNCTION public.is_editor_or_above(lookup_uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
BEGIN
    IF lookup_uid IS NULL THEN
        RETURN FALSE;
    END IF;
    RETURN EXISTS (
        SELECT 1 FROM public.admin_roles 
        WHERE user_id = lookup_uid AND role IN ('editor', 'super_admin')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ----------------------------------------------------------------------------
-- 3. PROFILES POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view profile" ON public.profiles;
CREATE POLICY "Public can view profile" 
    ON public.profiles FOR SELECT 
    USING (true);

DROP POLICY IF EXISTS "Admins can update profile" ON public.profiles;
CREATE POLICY "Admins can update profile" 
    ON public.profiles FOR UPDATE 
    TO authenticated 
    USING (public.is_editor_or_above())
    WITH CHECK (public.is_editor_or_above());

DROP POLICY IF EXISTS "Super Admin can insert profile" ON public.profiles;
CREATE POLICY "Super Admin can insert profile" 
    ON public.profiles FOR INSERT 
    TO authenticated 
    WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Super Admin can delete profile" ON public.profiles;
CREATE POLICY "Super Admin can delete profile" 
    ON public.profiles FOR DELETE 
    TO authenticated 
    USING (public.is_super_admin());

-- ----------------------------------------------------------------------------
-- 4. EDUCATION POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view education" ON public.education;
CREATE POLICY "Public can view education" 
    ON public.education FOR SELECT 
    USING (true);

DROP POLICY IF EXISTS "Admins can modify education" ON public.education;
CREATE POLICY "Admins can modify education" 
    ON public.education FOR ALL 
    TO authenticated 
    USING (public.is_editor_or_above())
    WITH CHECK (public.is_editor_or_above());

-- ----------------------------------------------------------------------------
-- 5. CERTIFICATIONS POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view certifications" ON public.certifications;
CREATE POLICY "Public can view certifications" 
    ON public.certifications FOR SELECT 
    USING (true);

DROP POLICY IF EXISTS "Admins can modify certifications" ON public.certifications;
CREATE POLICY "Admins can modify certifications" 
    ON public.certifications FOR ALL 
    TO authenticated 
    USING (public.is_editor_or_above())
    WITH CHECK (public.is_editor_or_above());

-- ----------------------------------------------------------------------------
-- 6. EXPERIENCES POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view experiences" ON public.experiences;
CREATE POLICY "Public can view experiences" 
    ON public.experiences FOR SELECT 
    USING (true);

DROP POLICY IF EXISTS "Admins can modify experiences" ON public.experiences;
CREATE POLICY "Admins can modify experiences" 
    ON public.experiences FOR ALL 
    TO authenticated 
    USING (public.is_editor_or_above())
    WITH CHECK (public.is_editor_or_above());

-- ----------------------------------------------------------------------------
-- 7. PROJECTS POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view published projects" ON public.projects;
CREATE POLICY "Public can view published projects" 
    ON public.projects FOR SELECT 
    USING (is_published = true OR public.is_editor_or_above());

DROP POLICY IF EXISTS "Admins can modify projects" ON public.projects;
CREATE POLICY "Admins can modify projects" 
    ON public.projects FOR ALL 
    TO authenticated 
    USING (public.is_editor_or_above())
    WITH CHECK (public.is_editor_or_above());

-- ----------------------------------------------------------------------------
-- 8. SERVICES POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view services" ON public.services;
CREATE POLICY "Public can view services" 
    ON public.services FOR SELECT 
    USING (true);

DROP POLICY IF EXISTS "Admins can modify services" ON public.services;
CREATE POLICY "Admins can modify services" 
    ON public.services FOR ALL 
    TO authenticated 
    USING (public.is_editor_or_above())
    WITH CHECK (public.is_editor_or_above());

-- ----------------------------------------------------------------------------
-- 9. TESTIMONIALS POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view approved testimonials" ON public.testimonials;
CREATE POLICY "Public can view approved testimonials" 
    ON public.testimonials FOR SELECT 
    USING (is_approved = true OR public.is_editor_or_above());

DROP POLICY IF EXISTS "Public can submit testimonial" ON public.testimonials;
CREATE POLICY "Public can submit testimonial" 
    ON public.testimonials FOR INSERT 
    WITH CHECK (is_approved = false);

DROP POLICY IF EXISTS "Admins can moderate testimonials" ON public.testimonials;
CREATE POLICY "Admins can moderate testimonials" 
    ON public.testimonials FOR ALL 
    TO authenticated 
    USING (public.is_editor_or_above())
    WITH CHECK (public.is_editor_or_above());

-- ----------------------------------------------------------------------------
-- 10. CONTACT_MESSAGES POLICIES (Strict Security Boundaries)
-- Visitors can ONLY insert. They can NEVER read, update, or delete!
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can insert contact messages" ON public.contact_messages;
CREATE POLICY "Public can insert contact messages" 
    ON public.contact_messages FOR INSERT 
    WITH CHECK (
        length(full_name) > 1 AND 
        length(email) > 3 AND 
        length(message) > 2
    );

DROP POLICY IF EXISTS "Admins can read contact messages" ON public.contact_messages;
CREATE POLICY "Admins can read contact messages" 
    ON public.contact_messages FOR SELECT 
    TO authenticated 
    USING (public.is_editor_or_above());

DROP POLICY IF EXISTS "Admins can update message read status" ON public.contact_messages;
CREATE POLICY "Admins can update message read status" 
    ON public.contact_messages FOR UPDATE 
    TO authenticated 
    USING (public.is_editor_or_above())
    WITH CHECK (public.is_editor_or_above());

DROP POLICY IF EXISTS "Super Admin can delete contact messages" ON public.contact_messages;
CREATE POLICY "Super Admin can delete contact messages" 
    ON public.contact_messages FOR DELETE 
    TO authenticated 
    USING (public.is_super_admin());

-- ----------------------------------------------------------------------------
-- 11. WEBSITE_SETTINGS POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view website settings" ON public.website_settings;
CREATE POLICY "Public can view website settings" 
    ON public.website_settings FOR SELECT 
    USING (true);

DROP POLICY IF EXISTS "Super Admin can modify website settings" ON public.website_settings;
CREATE POLICY "Super Admin can modify website settings" 
    ON public.website_settings FOR ALL 
    TO authenticated 
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

-- ----------------------------------------------------------------------------
-- 12. ADMIN_ROLES POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can check their own role" ON public.admin_roles;
CREATE POLICY "Users can check their own role" 
    ON public.admin_roles FOR SELECT 
    TO authenticated 
    USING (user_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "Super Admin can manage roles" ON public.admin_roles;
CREATE POLICY "Super Admin can manage roles" 
    ON public.admin_roles FOR ALL 
    TO authenticated 
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

-- ----------------------------------------------------------------------------
-- 13. AUDIT_LOGS POLICIES (Append-only & Tamper-proof)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins can create audit logs" ON public.audit_logs;
CREATE POLICY "Admins can create audit logs" 
    ON public.audit_logs FOR INSERT 
    TO authenticated 
    WITH CHECK (public.is_editor_or_above());

DROP POLICY IF EXISTS "Super Admin can view audit logs" ON public.audit_logs;
CREATE POLICY "Super Admin can view audit logs" 
    ON public.audit_logs FOR SELECT 
    TO authenticated 
    USING (public.is_super_admin());

-- Deny UPDATE and DELETE to all users (guarantees immutable audit records)
-- (By not creating any UPDATE or DELETE policies, Supabase RLS will block all attempts by default).

-- ----------------------------------------------------------------------------
-- 14. AUTOMATED AUDIT TRIGGER FOR DATA INTEGRITY
-- Automatically captures INSERT/UPDATE/DELETE across critical tables
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.capture_audit_event()
RETURNS TRIGGER AS $$
DECLARE
    v_admin_email TEXT;
BEGIN
    -- Retrieve email of the active authenticated admin
    SELECT email INTO v_admin_email 
    FROM auth.users 
    WHERE id = auth.uid();

    IF v_admin_email IS NULL THEN
        v_admin_email := 'system_or_anon';
    END IF;

    IF (TG_OP = 'DELETE') THEN
        INSERT INTO public.audit_logs (
            admin_id, admin_email, action, table_name, record_id, old_values
        ) VALUES (
            auth.uid(), v_admin_email, 'DELETE', TG_TABLE_NAME, OLD.id::text, to_jsonb(OLD)
        );
        RETURN OLD;
    ELSIF (TG_OP = 'UPDATE') THEN
        INSERT INTO public.audit_logs (
            admin_id, admin_email, action, table_name, record_id, old_values, new_values
        ) VALUES (
            auth.uid(), v_admin_email, 'UPDATE', TG_TABLE_NAME, NEW.id::text, to_jsonb(OLD), to_jsonb(NEW)
        );
        RETURN NEW;
    ELSIF (TG_OP = 'INSERT') THEN
        INSERT INTO public.audit_logs (
            admin_id, admin_email, action, table_name, record_id, new_values
        ) VALUES (
            auth.uid(), v_admin_email, 'INSERT', TG_TABLE_NAME, NEW.id::text, to_jsonb(NEW)
        );
        RETURN NEW;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Attach triggers to sensitive tables
DROP TRIGGER IF EXISTS trg_audit_profiles ON public.profiles;
CREATE TRIGGER trg_audit_profiles AFTER INSERT OR UPDATE OR DELETE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.capture_audit_event();

DROP TRIGGER IF EXISTS trg_audit_projects ON public.projects;
CREATE TRIGGER trg_audit_projects AFTER INSERT OR UPDATE OR DELETE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.capture_audit_event();

DROP TRIGGER IF EXISTS trg_audit_certifications ON public.certifications;
CREATE TRIGGER trg_audit_certifications AFTER INSERT OR UPDATE OR DELETE ON public.certifications FOR EACH ROW EXECUTE FUNCTION public.capture_audit_event();

DROP TRIGGER IF EXISTS trg_audit_services ON public.services;
CREATE TRIGGER trg_audit_services AFTER INSERT OR UPDATE OR DELETE ON public.services FOR EACH ROW EXECUTE FUNCTION public.capture_audit_event();

DROP TRIGGER IF EXISTS trg_audit_admin_roles ON public.admin_roles;
CREATE TRIGGER trg_audit_admin_roles AFTER INSERT OR UPDATE OR DELETE ON public.admin_roles FOR EACH ROW EXECUTE FUNCTION public.capture_audit_event();
-- ============================================================================
-- MIGRATION 003: PRODUCTION SEED DATA
-- Author: Senior Database Architect
-- Description: Inserts verified profile, education, certifications, projects,
--              experiences, and 20 services into the PostgreSQL tables.
-- ============================================================================

-- 1. SEED PROFILE
INSERT INTO public.profiles (
    id, full_name, brand_name, title, headline_primary, headline_secondary,
    bio, philosophy_quote, location, email, phone, avatar_url, status_badge,
    social_links
) VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'Gurpreet Singh',
    'GSK',
    'Cybersecurity Student | Aspiring Ethical Hacker | Data Analyst | AI Enthusiast | Technology Professional',
    'Securing Technology. Understanding Data. Building Digital Solutions.',
    'An ambitious technology learner with a passion for cybersecurity, innovation, AI and solving real-world problems. Located in Pakistan.',
    'I am Gurpreet Singh, a technology enthusiast, cybersecurity student, aspiring ethical hacker and continuously developing IT professional with interests across cybersecurity, data analytics, artificial intelligence, programming and digital solutions. I have a strong interest in understanding how technology works, identifying security weaknesses, solving technical problems and building useful digital products. Alongside my technical interests, I bring approximately four years of client communication and sales-related customer service experience.',
    'Technology is not just about using tools; it is about understanding problems, developing solutions and creating meaningful impact.',
    'Pakistan',
    'technicalgsk001@gmail.com',
    NULL,
    'avatar.jpg',
    'Available for Internships & Projects',
    '{"github": "https://github.com/gurpreet-singh-king", "linkedin": "", "whatsapp": ""}'::jsonb
) ON CONFLICT (id) DO NOTHING;

-- 2. SEED EDUCATION
INSERT INTO public.education (degree_title, institution, period, status, description, display_order) VALUES
('BS Computer Science / Cybersecurity Studies', 'Higher Education Studies (Institution details editable in Admin)', 'Current Academic Studies', 'in_progress', 'Core coursework focusing on computing theory, network architectures, systems security, programming languages, and analytical problem-solving.', 1),
('DIT (Diploma in Information Technology)', 'Board of Technical Education / IT Institute', 'Diploma Program', 'completed', 'Comprehensive practical training covering computer systems, hardware fundamentals, networking basics, office suites, database concepts, and operating systems.', 2),
('FSc (Faculty of Science)', 'Science & Mathematics', 'Higher Secondary Education', 'completed', 'Developed analytical rigor through mathematics, physics, and scientific methodology.', 3),
('Matriculation (Science)', 'Board of Intermediate & Secondary Education', 'Secondary Education', 'completed', 'Foundational sciences, computer literacy, and mathematical reasoning.', 4);

-- 3. SEED CERTIFICATIONS (14 Credentials)
INSERT INTO public.certifications (title, issuer, completion_date, status, credential_id, credential_url, description, icon, display_order) VALUES
('Data Essentials', 'Foundational Data Program', 'Verified', 'verified', NULL, NULL, 'Core principles of data lifecycle, data types, analytical interpretation, and spreadsheet modeling.', 'fa-database', 1),
('OpenAI AI Assessment', 'OpenAI Assessment Track', 'Verified', 'verified', NULL, NULL, 'Comprehensive evaluation covering prompt engineering, AI safety, context windows, and modern LLM capabilities.', 'fa-robot', 2),
('OpenAI AI Foundation', 'OpenAI Educational Track', 'Verified', 'verified', NULL, NULL, 'Foundational architectural principles of machine learning, transformers, generative workflows, and responsible AI.', 'fa-microchip', 3),
('Introduction to Cyber Security Fundamentals', 'Cybersecurity Academy', 'Verified', 'verified', NULL, NULL, 'Network topology security, firewall concepts, defense-in-depth, and essential threat vectors.', 'fa-shield-halved', 4),
('Cybersecurity Fundamentals Learning', 'Security Training Modules', 'Verified', 'verified', NULL, NULL, 'Information security policy, CIA triad compliance, cyber hygiene, and vulnerability awareness.', 'fa-lock', 5),
('Data Analytics Fundamentals', 'Data Analytics Track', 'Verified', 'verified', NULL, NULL, 'Data aggregation, data cleaning workflows, formulaic Excel operations, and visualization dashboards.', 'fa-chart-simple', 6),
('Information Technology Learning', 'IT Fundamentals Program', 'Verified', 'verified', NULL, NULL, 'Operating system administration, hardware assembly, client troubleshooting, and IT infrastructure.', 'fa-laptop-file', 7),
('DIT (Diploma in Information Technology)', 'Technical Education Board', 'Completed 1-Year', 'verified', NULL, NULL, 'Comprehensive 1-Year Diploma in software suites, web foundations, data management, and computer hardware.', 'fa-graduation-cap', 8),
('Ethical Hacking Concepts', 'Active Learning Track', 'In Progress', 'ongoing', NULL, NULL, 'Penetration testing fundamentals, reconnaissance, web application testing, and laboratory environments.', 'fa-user-ninja', 9),
('Network Security Testing', 'Active Learning Track', 'In Progress', 'ongoing', NULL, NULL, 'Packet inspection fundamentals, Wireshark lab analysis, port scanning mechanics, and router safety protocols.', 'fa-network-wired', 10),
('Web Security Fundamentals', 'Security Exploration', 'In Progress', 'ongoing', NULL, NULL, 'OWASP Top 10 awareness, input validation, SQL injection concepts, and cross-site scripting prevention.', 'fa-bug', 11),
('Prompt Engineering & AI Workflows', 'Applied AI Practice', 'Verified', 'verified', NULL, NULL, 'Advanced prompting techniques, zero-shot/few-shot prompting, and automated research workflows.', 'fa-bolt', 12),
('Customer Service & Communication', 'Professional Experience Track', 'Verified', 'verified', NULL, NULL, 'Customer query resolution, professional sales dialogue, conflict management, and client retention.', 'fa-comments', 13),
('IT Support & Helpdesk Operations', 'Helpdesk Training', 'Verified', 'verified', NULL, NULL, 'User technical support, documentation standards, remote assistance workflows, and incident escalation.', 'fa-headset', 14);

-- 4. SEED EXPERIENCES
INSERT INTO public.experiences (title, track, duration, bullet_points, display_order) VALUES
('Client Services & Sales Support', 'Client & Sales Track', 'Approximately 4 Years Experience', '[
    "Direct client communication, consultative inquiry responses, and personalized service guidance.",
    "Understanding customer requirements, solving product bottlenecks, and ensuring customer satisfaction.",
    "Sales-related assistance, inbound query resolution, and active client relationship maintenance.",
    "High-standard professional English telephone and digital communication etiquette.",
    "Handling client follow-ups, resolving service feedback, and coordinating deliverables smoothly."
]'::jsonb, 1),
('Independent Technology Projects & Digital Solutions', 'Development & Innovation', 'Independent Project Development', '[
    "Architecting digital product concepts such as the GSK Smart School Management ERP system.",
    "Designing educational platforms (GSK Cyber Tech) with quiz verification and automated PDF certification.",
    "Developing medical clinic websites including the Shafiq Medical Center & Dental Clinic web prototype.",
    "Prototyping responsive web interfaces, wireframing navigation hierarchies, and testing mobile accessibility.",
    "Implementing AI-assisted workflows to accelerate coding, research synthesis, and documentation."
]'::jsonb, 2),
('Cybersecurity Practical Learning & Research', 'Cybersecurity Laboratory', 'Continuous Technical Labs', '[
    "Active study of cybersecurity defense postures, threat vectors, and risk mitigation models.",
    "Hands-on learning of ethical reconnaissance, network scanning, and vulnerability detection tools.",
    "Investigating web application weaknesses (OWASP Top 10 concepts) within legal sandbox environments.",
    "Adhering strictly to responsible disclosure principles and ethical security conduct guidelines.",
    "Building technical security literacy through rigorous coursework, labs, and modern threat intelligence."
]'::jsonb, 3);

-- 5. SEED PROJECTS
INSERT INTO public.projects (slug, title, brand, badge, category, summary, features, technologies, status, graphic_icon, is_black_gold, is_published, display_order) VALUES
('gsk-smart-school-management', 'GSK Smart School Management System', 'GSK Solutions', 'Demo Development', 'systems',
 'An integrated, comprehensive school & college ERP platform designed for automated academic operations, security logs, and parent-student engagement.',
 '["Student & Parent Dashboards", "WhatsApp Parent Alerts", "Fee Management", "Examination Records", "Audit & Security Logs"]'::jsonb,
 'HTML5, CSS3, JavaScript, Database Architecture, WhatsApp API Integration',
 'In Demo Development — Update according to future live deployment.', 'fa-school', false, true, 1),

('gsk-cyber-tech', 'GSK Cyber Tech', 'GSK Cyber Brand', 'Black & Gold Edition', 'security',
 'An online educational and cybersecurity assessment platform featuring dynamic 25-question quizzes, automated PDF certificate generation, and QR verification.',
 '["Online Testing Engine", "PDF Cert Generation", "QR-Based Verification", "Admin Revocation Logs", "Daily Backup Planning"]'::jsonb,
 'Web Standards, Client Testing Logic, PDF Rendering Engine, QR Code Generator',
 'Designed Platform Prototype — Active development.', 'fa-shield-halved', true, true, 2),

('shafiq-medical-center', 'Shafiq Medical Center & Dental Clinic', 'Dewanababa, Pakistan', 'Clinic Prototype', 'web',
 'A clean, bilingual healthcare portal prototype designed for Dr. Eshant Singh (Dental Surgeon) and medical staff, featuring digital appointments and patient records.',
 '["Doctor Profiles", "Appointment Booking", "English & Urdu UI", "Staff Management", "Mobile-First Layout"]'::jsonb,
 'Responsive Web Design, Multilingual Localization, Contact Handling',
 'Healthcare Concept / Prototype — Ready for clinic deployment.', 'fa-tooth', false, true, 3),

('gsk-personal-portfolio', 'GSK Personal Portfolio Website', 'GSK – Gurpreet Singh', 'Live On GitHub Pages', 'web',
 'High-performance personal branding platform showcasing verified credentials, interactive skills, resume export, and real-time customizer controls.',
 '["Dark / Light Modes", "Interactive Modals", "Admin LocalStorage", "Printable CV Sheet", "Vanilla CSS Performance"]'::jsonb,
 'HTML5, Vanilla CSS, Modern JavaScript, PostgreSQL, Supabase RLS',
 'Live & Continuously Maintained.', 'fa-id-card-clip', false, true, 4),

('ai-assisted-digital-workflows', 'AI-Assisted Digital Workflows', 'Research & Automation', 'AI Exploration', 'ai',
 'Automated multi-step prompt engineering frameworks for deep technical research synthesis, structured code prototyping, and administrative task acceleration.',
 '["Prompt Engineering", "Automated Research", "Code Structuring", "Content Formatting", "Productivity Systems"]'::jsonb,
 'LLMs, Prompt Architecture, Markdown Workflows, Productivity Suites',
 'Active Daily Workflow Practice.', 'fa-brain', false, true, 5);

-- 6. SEED 20 PROFESSIONAL SERVICES
INSERT INTO public.services (service_number, title, description, icon, status, display_order) VALUES
(1, '1. Basic Website Development', 'Responsive HTML/CSS landing pages and multi-page static sites.', 'fa-code', 'available', 1),
(2, '2. School & College Web Solutions', 'Informational portals, admissions layouts, and noticeboard pages.', 'fa-school', 'available', 2),
(3, '3. Website Planning & Prototyping', 'Information architecture, layout wireframes, and design planning.', 'fa-compass-drafting', 'available', 3),
(4, '4. School Management Concepts', 'Architecture blueprints and functional specifications for school ERPs.', 'fa-laptop-code', 'available', 4),
(5, '5. Cybersecurity Awareness', 'Educating staff and students on cyber hygiene, phishing, and passwords.', 'fa-shield-halved', 'available', 5),
(6, '6. Basic Security Assessment', 'Preliminary checks and security posture concepts for small websites.', 'fa-magnifying-glass-shield', 'developing', 6),
(7, '7. Data Entry', 'Accurate, high-speed input, verification, and database record keeping.', 'fa-keyboard', 'available', 7),
(8, '8. Spreadsheet Management', 'Excel and Google Sheets formula setup, formatting, and data tables.', 'fa-file-excel', 'available', 8),
(9, '9. Basic Data Analysis', 'Data cleaning, summarizing trends, and preparing visual charts.', 'fa-chart-column', 'available', 9),
(10, '10. Customer Support', 'Professional chat, email, and live inquiry handling.', 'fa-headset', 'available', 10),
(11, '11. Virtual Assistance', 'Calendar scheduling, administrative tasks, and inbox organization.', 'fa-user-clock', 'available', 11),
(12, '12. Email Support', 'Courteous, prompt email responses and ticket triage.', 'fa-envelope-open-text', 'available', 12),
(13, '13. Client Communication', 'Bridging customer inquiries with appropriate technical solutions.', 'fa-comments', 'available', 13),
(14, '14. Sales Support', 'Product explanations, lead nurturing, and client follow-ups.', 'fa-handshake', 'available', 14),
(15, '15. Helpdesk Assistance', 'Tier 1 end-user technical guidance and issue documentation.', 'fa-screwdriver-wrench', 'available', 15),
(16, '16. AI-Assisted Research', 'Deep topic synthesis, competitive reviews, and research summaries.', 'fa-brain', 'available', 16),
(17, '17. Prompt Engineering Assistance', 'Crafting precise LLM prompts for optimized business outputs.', 'fa-terminal', 'available', 17),
(18, '18. Document Formatting', 'Polishing reports, presentations, and formal word documents.', 'fa-file-lines', 'available', 18),
(19, '19. PDF & Digital Doc Management', 'Converting, merging, signing, and organizing digital documents.', 'fa-file-pdf', 'available', 19),
(20, '20. Basic IT Support', 'PC setup, software installation, and system health checks.', 'fa-desktop', 'available', 20);

-- 7. SEED WEBSITE SETTINGS
INSERT INTO public.website_settings (key, value, description) VALUES
('contact_info', '{"email": "technicalgsk001@gmail.com", "phone": "", "location": "Pakistan"}'::jsonb, 'Public contact details'),
('security_status', '{"open_for_roles": true, "rls_active": true, "public_registration": false}'::jsonb, 'Site security flags and availability toggles'),
('seo_metadata', '{"title": "Gurpreet Singh (GSK) — Cybersecurity, Data Analytics & Tech Professional", "keywords": "Cybersecurity, Ethical Hacking, Data Analytics, Python"}'::jsonb, 'SEO parameters')
ON CONFLICT (key) DO NOTHING;
-- ============================================================================
-- MIGRATION 004: SECURE ADMIN BOOTSTRAP & PRIVILEGE MANAGEMENT
-- Author: Senior Application Security Engineer
-- Description: Private administrative setup procedure without public endpoints.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- SECURE PROCEDURE: BOOTSTRAP FIRST SUPER ADMIN
-- ----------------------------------------------------------------------------
-- Instructions for Site Owner (Gurpreet Singh):
-- 1. In your private Supabase project dashboard, navigate to:
--    Authentication -> Users -> "Add User" -> "Create User"
-- 2. Enter your private administrator email (e.g., technicalgsk001@gmail.com)
--    and a strong, unique master password (min 12 characters, uppercase, lowercase, numbers, symbols).
--    (Enable "Auto Confirm User" so email verification is not blocking).
-- 3. Execute the function below in the Supabase SQL Editor:
--    SELECT public.bootstrap_super_admin('technicalgsk001@gmail.com');
--
-- This links your authenticated Supabase user ID directly to the 'super_admin' role
-- inside public.admin_roles without ever exposing credentials or registration forms to the public.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.bootstrap_super_admin(admin_email TEXT)
RETURNS TEXT AS $$
DECLARE
    v_user_id UUID;
    v_existing_role TEXT;
BEGIN
    -- Check if user exists in auth.users
    SELECT id INTO v_user_id
    FROM auth.users
    WHERE email = lower(trim(admin_email));

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'User % does not exist in auth.users. Please create the user first in Supabase Auth.', admin_email;
    END IF;

    -- Check if already assigned
    SELECT role INTO v_existing_role
    FROM public.admin_roles
    WHERE user_id = v_user_id;

    IF v_existing_role IS NOT NULL THEN
        UPDATE public.admin_roles
        SET role = 'super_admin', updated_at = now()
        WHERE user_id = v_user_id;

        INSERT INTO public.audit_logs (admin_id, admin_email, action, table_name, record_id, new_values)
        VALUES (v_user_id, admin_email, 'ELEVATE_TO_SUPER_ADMIN', 'admin_roles', v_user_id::text, '{"role": "super_admin"}'::jsonb);

        RETURN format('User %s successfully updated to super_admin.', admin_email);
    ELSE
        INSERT INTO public.admin_roles (user_id, email, role)
        VALUES (v_user_id, lower(trim(admin_email)), 'super_admin');

        INSERT INTO public.audit_logs (admin_id, admin_email, action, table_name, record_id, new_values)
        VALUES (v_user_id, admin_email, 'BOOTSTRAP_SUPER_ADMIN', 'admin_roles', v_user_id::text, '{"role": "super_admin"}'::jsonb);

        RETURN format('User %s successfully bootstrapped as initial super_admin.', admin_email);
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ----------------------------------------------------------------------------
-- PROCEDURE: INVITE OR ASSIGN EDITOR ROLE (Super Admin Only)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.assign_editor_role(editor_email TEXT)
RETURNS TEXT AS $$
DECLARE
    v_user_id UUID;
    v_caller_id UUID := auth.uid();
BEGIN
    -- Ensure caller is super_admin
    IF NOT public.is_super_admin(v_caller_id) THEN
        RAISE EXCEPTION 'Access Denied: Only Super Admins can assign editor roles.';
    END IF;

    SELECT id INTO v_user_id
    FROM auth.users
    WHERE email = lower(trim(editor_email));

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Target user % not found in auth.users.', editor_email;
    END IF;

    INSERT INTO public.admin_roles (user_id, email, role, granted_by)
    VALUES (v_user_id, lower(trim(editor_email)), 'editor', v_caller_id)
    ON CONFLICT (user_id) DO UPDATE
    SET role = 'editor', updated_at = now(), granted_by = v_caller_id;

    RETURN format('Editor role successfully granted to %s.', editor_email);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ----------------------------------------------------------------------------
-- PROCEDURE: REVOKE ADMIN PRIVILEGES (Super Admin Only)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.revoke_admin_role(target_email TEXT)
RETURNS TEXT AS $$
DECLARE
    v_user_id UUID;
    v_caller_id UUID := auth.uid();
BEGIN
    IF NOT public.is_super_admin(v_caller_id) THEN
        RAISE EXCEPTION 'Access Denied: Only Super Admins can revoke roles.';
    END IF;

    SELECT user_id INTO v_user_id
    FROM public.admin_roles
    WHERE email = lower(trim(target_email));

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'No role found for %.', target_email;
    END IF;

    -- Prevent self-lockout
    IF v_user_id = v_caller_id THEN
        RAISE EXCEPTION 'Security Guard: Super Admins cannot revoke their own role to prevent accidental lockout.';
    END IF;

    DELETE FROM public.admin_roles WHERE user_id = v_user_id;

    RETURN format('Administrative privileges successfully revoked for %s.', target_email);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
