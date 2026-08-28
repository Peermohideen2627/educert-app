import { Router } from "express";
import db from "../lib/db.js";
import { requireAuth } from "../lib/auth.js";
import { norm } from "../lib/fields.js";

const router = Router();

// Search students within a batch
router.get("/batch/:batchId", requireAuth, (req, res) => {
  const batch = db.prepare("SELECT * FROM batches WHERE id = ?").get(req.params.batchId);
  if (!batch) return res.status(404).json({ error: "Batch not found." });
  const mapping = JSON.parse(batch.mapping);
  const q = norm(req.query.q || "");

  const rows = db.prepare("SELECT id, data FROM students WHERE batch_id = ? ORDER BY id ASC").all(req.params.batchId);
  let students = rows.map((r) => ({ id: r.id, ...JSON.parse(r.data) }));

  if (q) {
    const searchable = ["student_name", "register_number", "roll_number", "contact_number"]
      .map((k) => mapping[k])
      .filter(Boolean);
    students = students.filter((s) => searchable.some((col) => norm(s[col]).includes(q)));
  }
  res.json(students.slice(0, 200));
});

router.get("/:id", requireAuth, (req, res) => {
  const row = db.prepare("SELECT * FROM students WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Student not found." });
  res.json({ id: row.id, batch_id: row.batch_id, ...JSON.parse(row.data) });
});

// In-app edit of a student's stored record (does not touch the original Excel file)
router.put("/:id", requireAuth, (req, res) => {
  const row = db.prepare("SELECT * FROM students WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Student not found." });
  const { fields } = req.body || {};
  if (!fields || typeof fields !== "object") return res.status(400).json({ error: "fields object is required." });
  const current = JSON.parse(row.data);
  const updated = { ...current, ...fields };
  db.prepare("UPDATE students SET data = ?, updated_at = datetime('now') WHERE id = ?").run(JSON.stringify(updated), req.params.id);
  res.json({ id: row.id, ...updated });
});

router.delete("/:id", requireAuth, (req, res) => {
  const result = db.prepare("DELETE FROM students WHERE id = ?").run(req.params.id);
  if (!result.changes) return res.status(404).json({ error: "Student not found." });
  res.json({ deleted: true });
});

export default router;
