import { Router } from "express";
import db from "../lib/db.js";
import { requireAuth } from "../lib/auth.js";

const router = Router();

router.get("/", requireAuth, (req, res) => {
  const settings = db.prepare("SELECT * FROM settings WHERE id = 1").get();
  res.json(settings);
});

router.put("/", requireAuth, (req, res) => {
  const {
    institution_name = "", address = "", phone = "", email = "", website = "",
    principal_name = "", authorized_name = "", cert_prefix = "CERT",
    logo_data = null, principal_sig_data = null, seal_data = null,
  } = req.body || {};

  db.prepare(`
    UPDATE settings SET
      institution_name=@institution_name, address=@address, phone=@phone, email=@email,
      website=@website, principal_name=@principal_name, authorized_name=@authorized_name,
      cert_prefix=@cert_prefix,
      logo_data=COALESCE(@logo_data, logo_data),
      principal_sig_data=COALESCE(@principal_sig_data, principal_sig_data),
      seal_data=COALESCE(@seal_data, seal_data),
      updated_at=datetime('now')
    WHERE id = 1
  `).run({ institution_name, address, phone, email, website, principal_name, authorized_name, cert_prefix, logo_data, principal_sig_data, seal_data });

  res.json(db.prepare("SELECT * FROM settings WHERE id = 1").get());
});

export default router;
