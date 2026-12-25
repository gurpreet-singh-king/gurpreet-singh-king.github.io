/**
 * ============================================================================
 * GSK ENTERPRISE CONFIGURATION
 * Centralized Supabase Client Credentials & Security Flags
 * ============================================================================
 */

window.GSK_CONFIG = {
  // Allow dynamic connection from Admin Dashboard or pre-configured environment
  SUPABASE_URL: localStorage.getItem('gsk_supabase_url') || window.ENV_SUPABASE_URL || "https://your-project-id.supabase.co",
  SUPABASE_ANON_KEY: localStorage.getItem('gsk_supabase_anon_key') || window.ENV_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.your-anon-key-here",
  
  // Security & App Configuration
  APP_NAME: "GSK Enterprise Platform",
  VERSION: "2.1.0-enterprise",
  SESSION_TIMEOUT_MINUTES: 60,
  AUDIT_LOGS_ENABLED: true
};
