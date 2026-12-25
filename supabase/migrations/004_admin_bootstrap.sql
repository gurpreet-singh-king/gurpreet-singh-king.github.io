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
