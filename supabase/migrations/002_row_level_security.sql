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
