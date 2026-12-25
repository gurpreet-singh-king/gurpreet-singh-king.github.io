/**
 * ============================================================================
 * GSK ENTERPRISE CONFIGURATION
 * Centralized Supabase Client Credentials & Security Flags
 * ============================================================================
 * NOTE ON SECURITY:
 * In Supabase architecture, the `anon` key is a public key intended for browser clients.
 * True security is enforced by Row Level Security (RLS) policies on the PostgreSQL database.
 * NEVER place the `service_role` key here or anywhere in client-side code!
 */

window.GSK_CONFIG = {
  // Replace these with your actual Supabase project settings
  // Found at: Supabase Dashboard -> Project Settings -> API
  SUPABASE_URL: window.ENV_SUPABASE_URL || "https://your-project-id.supabase.co",
  SUPABASE_ANON_KEY: window.ENV_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.your-anon-key-here",
  
  // Security & App Configuration
  APP_NAME: "GSK Enterprise Platform",
  VERSION: "2.0.0-enterprise",
  SESSION_TIMEOUT_MINUTES: 60, // Auto logout after 60 mins of inactivity
  AUDIT_LOGS_ENABLED: true
};
