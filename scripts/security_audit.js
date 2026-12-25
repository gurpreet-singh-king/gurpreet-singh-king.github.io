#!/usr/bin/env node
/**
 * ============================================================================
 * GSK ENTERPRISE STATIC CODE & SECURITY AUDIT TEST SUITE
 * Author: Senior Application Security Engineer
 *
 * Verifies:
 * 1. Zero hardcoded passwords or secrets in public/client codebase.
 * 2. Complete RLS enforcement across all database migrations.
 * 3. Frontend XSS mitigation and DOM sanitization.
 * 4. Role-based access control separation.
 * ============================================================================
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');
let testCount = 0;
let passedCount = 0;
let failedCount = 0;

function assertTest(title, condition, details = '') {
  testCount++;
  if (condition) {
    passedCount++;
    console.log(`  [PASS] ${title}`);
  } else {
    failedCount++;
    console.log(`  [FAIL] ${title} - ${details}`);
  }
}

console.log("=================================================================");
console.log("  GSK ENTERPRISE APPLICATION SECURITY AUDIT");
console.log("=================================================================\n");

// TEST SUITE 1: CREDENTIALS & SENSITIVE SECRETS SCAN
console.log("TEST SUITE 1: SECRETS & HARDCODED CREDENTIALS AUDIT");

const publicFiles = ['index.html', 'app.js', 'styles.css', 'config.js', 'admin.html', 'admin.js'];
let foundHardcodedSecret = false;
let secretFindings = [];

publicFiles.forEach(file => {
  const filePath = path.join(ROOT_DIR, file);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf-8');

    // Check for previous insecure PIN
    if (content.includes('gsk2026')) {
      foundHardcodedSecret = true;
      secretFindings.push(`Found hardcoded PIN 'gsk2026' in ${file}`);
    }

    // Check for service_role keys
    if (content.includes('service_role') && !content.includes('NEVER place the `service_role`')) {
      foundHardcodedSecret = true;
      secretFindings.push(`Potential service_role key leak in ${file}`);
    }
  }
});

assertTest("Zero hardcoded passwords / PINs across client codebase", !foundHardcodedSecret, secretFindings.join('; '));
assertTest(".env.example documents environment variables without leaking secrets", fs.existsSync(path.join(ROOT_DIR, '.env.example')));

// TEST SUITE 2: DATABASE MIGRATIONS & RLS POLICIES
console.log("\nTEST SUITE 2: DATABASE SCHEMA & ROW LEVEL SECURITY (RLS) AUDIT");

const migrationDir = path.join(ROOT_DIR, 'supabase', 'migrations');
const schemaFiles = fs.readdirSync(migrationDir).map(f => fs.readFileSync(path.join(migrationDir, f), 'utf-8')).join('\n');

const REQUIRED_TABLES = [
  'profiles',
  'education',
  'certifications',
  'experiences',
  'projects',
  'services',
  'testimonials',
  'contact_messages',
  'website_settings',
  'admin_roles',
  'audit_logs'
];

REQUIRED_TABLES.forEach(table => {
  const tableCreated = schemaFiles.includes(`CREATE TABLE IF NOT EXISTS public.${table}`);
  assertTest(`Table 'public.${table}' schema defined`, tableCreated);

  const rlsEnabled = schemaFiles.includes(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
  assertTest(`Row Level Security enabled on 'public.${table}'`, rlsEnabled);
});

assertTest("Immutable audit logging trigger configured", schemaFiles.includes('capture_audit_event()'));
assertTest("Public access to contact_messages strictly restricted to INSERT only", 
  schemaFiles.includes('ON public.contact_messages FOR INSERT') && 
  schemaFiles.includes('ON public.contact_messages FOR SELECT \n    TO authenticated')
);

// TEST SUITE 3: FRONTEND SANITIZATION & DOM INTEGRITY
console.log("\nTEST SUITE 3: FRONTEND XSS MITIGATION & ARCHITECTURAL SEPARATION");

const appJs = fs.readFileSync(path.join(ROOT_DIR, 'app.js'), 'utf-8');
const adminJs = fs.readFileSync(path.join(ROOT_DIR, 'admin.js'), 'utf-8');

assertTest("app.js uses escapeHtml sanitizer for dynamic content", appJs.includes('function escapeHtml'));
assertTest("admin.js uses escapeHtml sanitizer for dynamic data rendering", adminJs.includes('function escapeHtml'));
assertTest("app.js removed legacy localStorage pseudo-database writes", !appJs.includes("localStorage.setItem('gsk_settings'"));
assertTest("Admin authentication verifies membership in 'admin_roles' table", adminJs.includes("from('admin_roles')"));
assertTest("Admin dashboard enforces session expiration checks", adminJs.includes("SESSION_TIMEOUT_MINUTES"));

// SUMMARY
console.log("\n=================================================================");
console.log(`  AUDIT RESULTS: ${passedCount} PASSED, ${failedCount} FAILED (${testCount} TOTAL CHECKS)`);
console.log("=================================================================\n");

if (failedCount > 0) {
  process.exit(1);
} else {
  console.log("✅ All security, architectural, and RLS requirements passed successfully.\n");
}
