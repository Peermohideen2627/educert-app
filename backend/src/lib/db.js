import { createClient } from "@libsql/client";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Local development: stores in backend/data/educert.db (a real file, no account needed).
// Production (Render, etc.): set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN env vars to use
// a free Turso cloud database instead, so data survives server restarts/redeploys without
// needing a paid Render disk.
let url = process.env.TURSO_DATABASE_URL;
let authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  const dataDir = path.join(__dirname, "..", "..", "data");
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  url = `file:${path.join(dataDir, "educert.db")}`;
}

const client = createClient(url.startsWith("file:") ? { url } : { url, authToken });

// ---- Thin async helpers so the rest of the app reads like simple SQL calls ----
export async function dbRun(sql, args = []) {
  const res = await client.execute({ sql, args });
  return { lastInsertRowid: res.lastInsertRowid, changes: res.rowsAffected };
}
export async function dbGet(sql, args = []) {
  const res = await client.execute({ sql, args });
  return res.rows[0] || null;
}
export async function dbAll(sql, args = []) {
  const res = await client.execute({ sql, args });
  return res.rows;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    institution_name TEXT DEFAULT '',
    address TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',
    website TEXT DEFAULT '',
    principal_name TEXT DEFAULT '',
    authorized_name TEXT DEFAULT '',
    cert_prefix TEXT DEFAULT 'CERT',
    logo_data TEXT DEFAULT NULL,
    principal_sig_data TEXT DEFAULT NULL,
    seal_data TEXT DEFAULT NULL,
    updated_at TEXT DEFAULT (datetime('now'))
  )`,
  `INSERT OR IGNORE INTO settings (id) VALUES (1)`,
  `CREATE TABLE IF NOT EXISTS templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    body TEXT NOT NULL,
    required_fields TEXT NOT NULL DEFAULT '[]',
    is_builtin INTEGER NOT NULL DEFAULT 0,
    cert_counter INTEGER NOT NULL DEFAULT 1,
    cert_code TEXT NOT NULL DEFAULT 'CERT',
    background_image TEXT DEFAULT NULL,
    field_positions TEXT DEFAULT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS batches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    source_filename TEXT,
    columns TEXT NOT NULL DEFAULT '[]',
    mapping TEXT NOT NULL DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    batch_id INTEGER NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    data TEXT NOT NULL DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_students_batch ON students(batch_id)`,
  `CREATE TABLE IF NOT EXISTS activity_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL,
    template_name TEXT,
    student_name TEXT,
    register_number TEXT,
    count INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
];

export async function initSchema() {
  for (const stmt of SCHEMA_STATEMENTS) {
    await client.execute(stmt);
  }
  // Migrate older databases that predate the background_image/field_positions columns.
  const cols = await client.execute(`PRAGMA table_info(templates)`);
  const names = cols.rows.map((r) => r.name);
  if (!names.includes("background_image")) {
    await client.execute(`ALTER TABLE templates ADD COLUMN background_image TEXT DEFAULT NULL`);
  }
  if (!names.includes("field_positions")) {
    await client.execute(`ALTER TABLE templates ADD COLUMN field_positions TEXT DEFAULT NULL`);
  }
}

export default client;
export { client };
