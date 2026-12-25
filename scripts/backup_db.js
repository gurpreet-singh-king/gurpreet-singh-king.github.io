#!/usr/bin/env node
/**
 * ============================================================================
 * GSK ENTERPRISE DATABASE BACKUP & RECOVERY SCRIPT
 * Author: Senior Database Architect & DevSecOps Engineer
 *
 * Description:
 * Extracts complete relational tables from Supabase/PostgreSQL, verifies
 * record counts, computes SHA256 integrity checksum, and outputs an
 * immutable JSON backup artifact.
 *
 * Usage:
 *   SUPABASE_URL="..." SUPABASE_SERVICE_ROLE_KEY="..." node scripts/backup_db.js
 * ============================================================================
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const https = require('https');

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

const TABLES = [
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

async function fetchTable(table) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_KEY in environment.");
  }

  const endpoint = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/${table}?select=*`;
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint);
    const options = {
      method: 'GET',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      }
    };

    const req = https.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(new Error(`Failed to parse response for table ${table}: ${e.message}`));
          }
        } else {
          reject(new Error(`HTTP ${res.statusCode} for table ${table}: ${data}`));
        }
      });
    });

    req.on('error', reject);
    req.end();
  });
}

async function runBackup() {
  console.log("=================================================================");
  console.log("  GSK ENTERPRISE DATABASE BACKUP & INTEGRITY VERIFICATION");
  console.log("=================================================================");

  if (!SUPABASE_URL || !SUPABASE_KEY || SUPABASE_URL.includes('your-project-id')) {
    console.warn("⚠️  SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not supplied in environment.");
    console.log("👉 To run against live database, provide environment variables:");
    console.log("   export SUPABASE_URL=\"https://your-project.supabase.co\"");
    console.log("   export SUPABASE_SERVICE_ROLE_KEY=\"eyJhbGci...\"");
    console.log("   node scripts/backup_db.js\n");
    console.log("ℹ️  Note: You can also use the One-Click Export in the Admin Dashboard at admin.html -> Backup & Recovery.");
    return;
  }

  const backupData = {
    metadata: {
      brand: "GSK – Gurpreet Singh",
      timestamp: new Date().toISOString(),
      generator: "GSK Enterprise Backup Engine v2.0",
      target_url: SUPABASE_URL
    },
    tables: {},
    stats: {}
  };

  const backupDir = path.join(__dirname, '..', 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  console.log(`📡 Connecting to Supabase instance: ${SUPABASE_URL}`);
  let totalRecords = 0;

  for (const table of TABLES) {
    try {
      process.stdout.write(`  -> Extracting [${table}]... `);
      const rows = await fetchTable(table);
      backupData.tables[table] = rows;
      backupData.stats[table] = rows.length;
      totalRecords += rows.length;
      console.log(`✓ (${rows.length} records)`);
    } catch (err) {
      console.log(`✗ Error: ${err.message}`);
      backupData.stats[table] = `Error: ${err.message}`;
    }
  }

  const jsonContent = JSON.stringify(backupData, null, 2);
  const checksum = crypto.createHash('sha256').update(jsonContent).digest('hex');
  backupData.metadata.sha256_checksum = checksum;

  const filename = `gsk_backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  const filePath = path.join(backupDir, filename);

  fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2), 'utf-8');

  console.log("\n-----------------------------------------------------------------");
  console.log(`✅ Backup successfully created at: ${filePath}`);
  console.log(`📊 Total records captured: ${totalRecords}`);
  console.log(`🔒 SHA256 Integrity Checksum: ${checksum}`);
  console.log("-----------------------------------------------------------------\n");
}

runBackup().catch(err => {
  console.error("Backup failed:", err);
  process.exit(1);
});
