import { Router } from "express";
import { dbGet, dbRun } from "../lib/db.js";
import { requireAuth } from "../lib/auth.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  const settings = await dbGet("SELECT * FROM settings WHERE id = 1");
  res.json(settings);
});

router.put("/", requireAuth, async (req, res) => {
  const {
    institution_name = "", address = "", phone = "", email = "", website = "",
    principal_name = "", authorized_name = "", cert_prefix = "CERT",
    logo_data = null, principal_sig_data = null, seal_data = null,
  } = req.body || {};

  const current = await dbGet("SELECT * FROM settings WHERE id = 1");

  await dbRun(
    `UPDATE settings SET
      institution_name=?, address=?, phone=?, email=?, website=?,
      principal_name=?, authorized_name=?, cert_prefix=?,
      logo_data=?, principal_sig_data=?, seal_data=?,
      updated_at=datetime('now')
    WHERE id = 1`,
    [
      institution_name, address, phone, email, website,
      principal_name, authorized_name, cert_prefix,
      logo_data ?? current.logo_data,
      principal_sig_data ?? current.principal_sig_data,
      seal_data ?? current.seal_data,
    ]
  );

  res.json(await dbGet("SELECT * FROM settings WHERE id = 1"));
});

export default router;
