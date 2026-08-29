import { Router } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import { client, dbGet, dbAll, dbRun } from "../lib/db.js";
import { requireAuth } from "../lib/auth.js";
import { autoMapColumns } from "../lib/fields.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

router.get("/", requireAuth, async (req, res) => {
  const rows = await dbAll(`
    SELECT b.*, (SELECT COUNT(*) FROM students s WHERE s.batch_id = b.id) AS student_count
    FROM batches b ORDER BY created_at DESC
  `);
  res.json(rows.map((b) => ({ ...b, columns: JSON.parse(b.columns), mapping: JSON.parse(b.mapping) })));
});

router.get("/:id", requireAuth, async (req, res) => {
  const batch = await dbGet("SELECT * FROM batches WHERE id = ?", [req.params.id]);
  if (!batch) return res.status(404).json({ error: "Batch not found." });
  const students = await dbAll("SELECT id, data FROM students WHERE batch_id = ? ORDER BY id ASC", [req.params.id]);
  res.json({
    ...batch,
    columns: JSON.parse(batch.columns),
    mapping: JSON.parse(batch.mapping),
    students: students.map((s) => ({ id: s.id, ...JSON.parse(s.data) })),
  });
});

// Upload a new named batch from an Excel file. Parsed once here; every row is
// stored in the database from then on, so the file never needs re-uploading.
router.post("/", requireAuth, upload.single("file"), async (req, res) => {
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

  try {
    const insertBatchRes = await client.execute({
      sql: "INSERT INTO batches (name, source_filename, columns, mapping) VALUES (?, ?, ?, ?)",
      args: [name.trim(), req.file.originalname, JSON.stringify(headers), JSON.stringify(mapping)],
    });
    const batchId = insertBatchRes.lastInsertRowid;

    // batch-insert all student rows in one transaction for speed & atomicity
    const statements = json.map((row) => {
      const clean = {};
      for (const [k, v] of Object.entries(row)) clean[k] = v instanceof Date ? v.toISOString() : v;
      return { sql: "INSERT INTO students (batch_id, data) VALUES (?, ?)", args: [batchId, JSON.stringify(clean)] };
    });
    await client.batch(statements, "write");

    const batch = await dbGet("SELECT * FROM batches WHERE id = ?", [batchId]);
    res.status(201).json({
      ...batch,
      columns: JSON.parse(batch.columns),
      mapping: JSON.parse(batch.mapping),
      student_count: json.length,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not save this batch. Please try again." });
  }
});

router.put("/:id/mapping", requireAuth, async (req, res) => {
  const batch = await dbGet("SELECT * FROM batches WHERE id = ?", [req.params.id]);
  if (!batch) return res.status(404).json({ error: "Batch not found." });
  const { mapping } = req.body || {};
  if (!mapping || typeof mapping !== "object") return res.status(400).json({ error: "mapping object is required." });
  await dbRun("UPDATE batches SET mapping = ?, updated_at = datetime('now') WHERE id = ?", [JSON.stringify(mapping), req.params.id]);
  res.json({ ok: true });
});

router.put("/:id/rename", requireAuth, async (req, res) => {
  const { name } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: "Name is required." });
  const result = await dbRun("UPDATE batches SET name = ?, updated_at = datetime('now') WHERE id = ?", [name.trim(), req.params.id]);
  if (!result.changes) return res.status(404).json({ error: "Batch not found." });
  res.json({ ok: true });
});

router.delete("/:id", requireAuth, async (req, res) => {
  await dbRun("DELETE FROM students WHERE batch_id = ?", [req.params.id]);
  const result = await dbRun("DELETE FROM batches WHERE id = ?", [req.params.id]);
  if (!result.changes) return res.status(404).json({ error: "Batch not found." });
  res.json({ deleted: true });
});

export default router;
