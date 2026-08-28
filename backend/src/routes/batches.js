import { Router } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import db from "../lib/db.js";
import { requireAuth } from "../lib/auth.js";
import { autoMapColumns } from "../lib/fields.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

router.get("/", requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT b.*, (SELECT COUNT(*) FROM students s WHERE s.batch_id = b.id) AS student_count
    FROM batches b ORDER BY created_at DESC
  `).all();
  res.json(rows.map((b) => ({ ...b, columns: JSON.parse(b.columns), mapping: JSON.parse(b.mapping) })));
});

router.get("/:id", requireAuth, (req, res) => {
  const batch = db.prepare("SELECT * FROM batches WHERE id = ?").get(req.params.id);
  if (!batch) return res.status(404).json({ error: "Batch not found." });
  const students = db.prepare("SELECT id, data FROM students WHERE batch_id = ? ORDER BY id ASC").all(req.params.id);
  res.json({
    ...batch,
    columns: JSON.parse(batch.columns),
    mapping: JSON.parse(batch.mapping),
    students: students.map((s) => ({ id: s.id, ...JSON.parse(s.data) })),
  });
});

// Upload a new named batch from an Excel file. Parsed once here; every row is
// stored in the database from then on, so the file never needs re-uploading.
router.post("/", requireAuth, upload.single("file"), (req, res) => {
  const { name } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: "Please give this batch a name (e.g. \"2026 Batch\")." });
  if (!req.file) return res.status(400).json({ error: "No Excel file was uploaded." });

  let workbook;
  try {
    workbook = XLSX.read(req.file.buffer, { type: "buffer", cellDates: true });
  } catch {
    return res.status(400).json({ error: "Could not read this Excel file. It may be corrupted or in an unsupported format." });
  }
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const json = XLSX.utils.sheet_to_json(sheet, { defval: "" });
  if (!json.length) return res.status(400).json({ error: "This Excel file appears to be empty." });

  const headers = Object.keys(json[0]);
  const mapping = autoMapColumns(headers);

  const insertBatch = db.prepare(`
    INSERT INTO batches (name, source_filename, columns, mapping) VALUES (?, ?, ?, ?)
  `);
  const insertStudent = db.prepare(`INSERT INTO students (batch_id, data) VALUES (?, ?)`);

  const tx = db.transaction(() => {
    const result = insertBatch.run(name.trim(), req.file.originalname, JSON.stringify(headers), JSON.stringify(mapping));
    const batchId = result.lastInsertRowid;
    for (const row of json) {
      // dates parsed by xlsx become JS Date objects; serialize to ISO for JSON storage
      const clean = {};
      for (const [k, v] of Object.entries(row)) clean[k] = v instanceof Date ? v.toISOString() : v;
      insertStudent.run(batchId, JSON.stringify(clean));
    }
    return batchId;
  });

  const batchId = tx();
  const batch = db.prepare("SELECT * FROM batches WHERE id = ?").get(batchId);
  res.status(201).json({
    ...batch,
    columns: JSON.parse(batch.columns),
    mapping: JSON.parse(batch.mapping),
    student_count: json.length,
  });
});

router.put("/:id/mapping", requireAuth, (req, res) => {
  const batch = db.prepare("SELECT * FROM batches WHERE id = ?").get(req.params.id);
  if (!batch) return res.status(404).json({ error: "Batch not found." });
  const { mapping } = req.body || {};
  if (!mapping || typeof mapping !== "object") return res.status(400).json({ error: "mapping object is required." });
  db.prepare("UPDATE batches SET mapping = ?, updated_at = datetime('now') WHERE id = ?").run(JSON.stringify(mapping), req.params.id);
  res.json({ ok: true });
});

router.put("/:id/rename", requireAuth, (req, res) => {
  const { name } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: "Name is required." });
  const result = db.prepare("UPDATE batches SET name = ?, updated_at = datetime('now') WHERE id = ?").run(name.trim(), req.params.id);
  if (!result.changes) return res.status(404).json({ error: "Batch not found." });
  res.json({ ok: true });
});

router.delete("/:id", requireAuth, (req, res) => {
  const result = db.prepare("DELETE FROM batches WHERE id = ?").run(req.params.id);
  if (!result.changes) return res.status(404).json({ error: "Batch not found." });
  res.json({ deleted: true });
});

export default router;
