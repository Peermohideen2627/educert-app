import { Router } from "express";
import { dbGet, dbAll, dbRun } from "../lib/db.js";
import { requireAuth } from "../lib/auth.js";

const router = Router();

function serialize(t) {
  return { ...t, required_fields: JSON.parse(t.required_fields || "[]"), is_builtin: !!t.is_builtin };
}

router.get("/", requireAuth, async (req, res) => {
  const rows = await dbAll("SELECT * FROM templates ORDER BY is_builtin DESC, name ASC");
  res.json(rows.map(serialize));
});

router.post("/", requireAuth, async (req, res) => {
  const { id, name, description = "", body, required_fields = ["student_name"], cert_code = "CERT" } = req.body || {};
  if (!id || !name || !body) return res.status(400).json({ error: "id, name and body are required." });
  const exists = await dbGet("SELECT id FROM templates WHERE id = ?", [id]);
  if (exists) return res.status(409).json({ error: "A template with this id already exists." });
  await dbRun(
    `INSERT INTO templates (id, name, description, body, required_fields, is_builtin, cert_code)
     VALUES (?, ?, ?, ?, ?, 0, ?)`,
    [id, name, description, body, JSON.stringify(required_fields), cert_code]
  );
  res.status(201).json(serialize(await dbGet("SELECT * FROM templates WHERE id = ?", [id])));
});

router.put("/:id", requireAuth, async (req, res) => {
  const tpl = await dbGet("SELECT * FROM templates WHERE id = ?", [req.params.id]);
  if (!tpl) return res.status(404).json({ error: "Template not found." });
  const { name = tpl.name, description = tpl.description, body = tpl.body, required_fields, cert_code = tpl.cert_code } = req.body || {};
  await dbRun(
    `UPDATE templates SET name=?, description=?, body=?, required_fields=?, cert_code=?, updated_at=datetime('now') WHERE id=?`,
    [name, description, body, JSON.stringify(required_fields || JSON.parse(tpl.required_fields)), cert_code, req.params.id]
  );
  res.json(serialize(await dbGet("SELECT * FROM templates WHERE id = ?", [req.params.id])));
});

router.delete("/:id", requireAuth, async (req, res) => {
  const tpl = await dbGet("SELECT * FROM templates WHERE id = ?", [req.params.id]);
  if (!tpl) return res.status(404).json({ error: "Template not found." });
  if (tpl.is_builtin) return res.status(400).json({ error: "Built-in templates cannot be deleted." });
  await dbRun("DELETE FROM templates WHERE id = ?", [req.params.id]);
  res.json({ deleted: true });
});

export default router;
