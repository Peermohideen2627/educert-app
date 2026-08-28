import { Router } from "express";
import db from "../lib/db.js";
import { requireAuth } from "../lib/auth.js";

const router = Router();

function serialize(t) {
  return { ...t, required_fields: JSON.parse(t.required_fields || "[]"), is_builtin: !!t.is_builtin };
}

router.get("/", requireAuth, (req, res) => {
  const rows = db.prepare("SELECT * FROM templates ORDER BY is_builtin DESC, name ASC").all();
  res.json(rows.map(serialize));
});

router.post("/", requireAuth, (req, res) => {
  const { id, name, description = "", body, required_fields = ["student_name"], cert_code = "CERT" } = req.body || {};
  if (!id || !name || !body) return res.status(400).json({ error: "id, name and body are required." });
  const exists = db.prepare("SELECT id FROM templates WHERE id = ?").get(id);
  if (exists) return res.status(409).json({ error: "A template with this id already exists." });
  db.prepare(`
    INSERT INTO templates (id, name, description, body, required_fields, is_builtin, cert_code)
    VALUES (@id, @name, @description, @body, @required_fields, 0, @cert_code)
  `).run({ id, name, description, body, required_fields: JSON.stringify(required_fields), cert_code });
  res.status(201).json(serialize(db.prepare("SELECT * FROM templates WHERE id = ?").get(id)));
});

router.put("/:id", requireAuth, (req, res) => {
  const tpl = db.prepare("SELECT * FROM templates WHERE id = ?").get(req.params.id);
  if (!tpl) return res.status(404).json({ error: "Template not found." });
  const { name = tpl.name, description = tpl.description, body = tpl.body, required_fields, cert_code = tpl.cert_code } = req.body || {};
  db.prepare(`
    UPDATE templates SET name=@name, description=@description, body=@body,
      required_fields=@required_fields, cert_code=@cert_code, updated_at=datetime('now')
    WHERE id=@id
  `).run({ id: req.params.id, name, description, body, required_fields: JSON.stringify(required_fields || JSON.parse(tpl.required_fields)), cert_code });
  res.json(serialize(db.prepare("SELECT * FROM templates WHERE id = ?").get(req.params.id)));
});

router.delete("/:id", requireAuth, (req, res) => {
  const tpl = db.prepare("SELECT * FROM templates WHERE id = ?").get(req.params.id);
  if (!tpl) return res.status(404).json({ error: "Template not found." });
  if (tpl.is_builtin) return res.status(400).json({ error: "Built-in templates cannot be deleted." });
  db.prepare("DELETE FROM templates WHERE id = ?").run(req.params.id);
  res.json({ deleted: true });
});

export default router;
