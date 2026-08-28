import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "..", "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, "educert.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS settings (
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
);

INSERT OR IGNORE INTO settings (id) VALUES (1);

CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  body TEXT NOT NULL,
  required_fields TEXT NOT NULL DEFAULT '[]',
  is_builtin INTEGER NOT NULL DEFAULT 0,
  cert_counter INTEGER NOT NULL DEFAULT 1,
  cert_code TEXT NOT NULL DEFAULT 'CERT',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- A "batch" is one named Excel upload (e.g. "2026 Batch"). Batches are kept
-- separate from each other and switchable, per the administrator's request.
CREATE TABLE IF NOT EXISTS batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  source_filename TEXT,
  columns TEXT NOT NULL DEFAULT '[]',   -- JSON array of original excel headers
  mapping TEXT NOT NULL DEFAULT '{}',   -- JSON: appField -> excel header
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id INTEGER NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  data TEXT NOT NULL DEFAULT '{}',      -- JSON: raw row data keyed by original excel headers
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_students_batch ON students(batch_id);

CREATE TABLE IF NOT EXISTS activity_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,          -- 'single' | 'bulk'
  template_name TEXT,
  student_name TEXT,
  register_number TEXT,
  count INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);
`);

export default db;
