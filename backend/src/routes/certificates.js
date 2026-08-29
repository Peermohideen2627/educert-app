import { Router } from "express";
import archiver from "archiver";
import { dbGet, dbAll, dbRun } from "../lib/db.js";
import { requireAuth } from "../lib/auth.js";
import { missingRequiredFields, fieldLabel, studentValueFromRow } from "../lib/fields.js";
import { renderCertificateDocument, nextCertNumber, safeFileName } from "../lib/certificateHtml.js";
import { htmlToPdfBuffer } from "../lib/pdf.js";

const router = Router();
const dbHelpers = { dbGet, dbRun };

async function getTemplateOr404(id, res) {
  const tpl = await dbGet("SELECT * FROM templates WHERE id = ?", [id]);
  if (!tpl) { res.status(404).json({ error: "Certificate template not found." }); return null; }
  return tpl;
}
async function getBatchOr404(id, res) {
  const batch = await dbGet("SELECT * FROM batches WHERE id = ?", [id]);
  if (!batch) { res.status(404).json({ error: "Batch not found." }); return null; }
  return batch;
}
async function getStudentOr404(id, res) {
  const row = await dbGet("SELECT * FROM students WHERE id = ?", [id]);
  if (!row) { res.status(404).json({ error: "Student not found." }); return null; }
  return row;
}

// Validate whether a certificate CAN be generated for a student, without generating it.
router.post("/validate", requireAuth, async (req, res) => {
  const { templateId, batchId, studentId } = req.body || {};
  const tpl = await getTemplateOr404(templateId, res); if (!tpl) return;
  const batch = await getBatchOr404(batchId, res); if (!batch) return;
  const student = await getStudentOr404(studentId, res); if (!student) return;
  const settings = await dbGet("SELECT * FROM settings WHERE id = 1");
  const mapping = JSON.parse(batch.mapping);
  const rowData = JSON.parse(student.data);
  const missing = missingRequiredFields(tpl, rowData, mapping, settings);
  res.json({ ok: missing.length === 0, missing: missing.map((m) => ({ key: m, label: fieldLabel(m) })) });
});

router.post("/generate", requireAuth, async (req, res) => {
  const { templateId, batchId, studentId } = req.body || {};
  const tpl = await getTemplateOr404(templateId, res); if (!tpl) return;
  const batch = await getBatchOr404(batchId, res); if (!batch) return;
  const student = await getStudentOr404(studentId, res); if (!student) return;
  const settings = await dbGet("SELECT * FROM settings WHERE id = 1");
  const mapping = JSON.parse(batch.mapping);
  const rowData = JSON.parse(student.data);

  const missing = missingRequiredFields(tpl, rowData, mapping, settings);
  if (missing.length) {
    return res.status(422).json({ error: "Required fields are missing for this certificate.", missing: missing.map((m) => ({ key: m, label: fieldLabel(m) })) });
  }

  try {
    const certNumber = await nextCertNumber(dbHelpers, tpl.id, settings.cert_prefix);
    const html = renderCertificateDocument({ template: tpl, rowData, mapping, settings, certNumber });
    const pdf = await htmlToPdfBuffer(html);

    const name = studentValueFromRow(rowData, mapping, "student_name", settings);
    const reg = studentValueFromRow(rowData, mapping, "register_number", settings);
    const fname = `${tpl.name.replace(/\s+/g, "")}_${safeFileName(name)}_${safeFileName(reg)}.pdf`;

    await dbRun(
      `INSERT INTO activity_log (kind, template_name, student_name, register_number, count) VALUES ('single', ?, ?, ?, 1)`,
      [tpl.name, name, reg]
    );

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
    res.send(pdf);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Certificate generation failed. Please try again." });
  }
});

// Bulk generation: streams a ZIP of individually-named PDFs back to the client.
// Failures for individual students do not stop the batch; a manifest of
// successes/failures is included in the ZIP as generation_report.txt.
router.post("/bulk", requireAuth, async (req, res) => {
  const { templateId, batchId, studentIds } = req.body || {};
  const tpl = await getTemplateOr404(templateId, res); if (!tpl) return;
  const batch = await getBatchOr404(batchId, res); if (!batch) return;
  if (!Array.isArray(studentIds) || !studentIds.length) {
    return res.status(400).json({ error: "No students selected." });
  }
  const settings = await dbGet("SELECT * FROM settings WHERE id = 1");
  const mapping = JSON.parse(batch.mapping);

  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", `attachment; filename="${tpl.name.replace(/\s+/g, "_")}_Certificates.zip"`);

  const archive = archiver("zip", { zlib: { level: 9 } });
  archive.on("error", (err) => { console.error(err); try { res.status(500).end(); } catch {} });
  archive.pipe(res);

  const errors = [];
  let done = 0, failed = 0;

  for (const sid of studentIds) {
    const row = await dbGet("SELECT * FROM students WHERE id = ?", [sid]);
    if (!row) { failed++; errors.push(`Student id ${sid}: not found.`); continue; }
    const rowData = JSON.parse(row.data);
    const name = studentValueFromRow(rowData, mapping, "student_name", settings) || `student_${sid}`;
    const missing = missingRequiredFields(tpl, rowData, mapping, settings);
    if (missing.length) {
      failed++;
      errors.push(`Certificate generation failed for ${name}: ${missing.map(fieldLabel).join(", ")} missing.`);
      continue;
    }
    try {
      const certNumber = await nextCertNumber(dbHelpers, tpl.id, settings.cert_prefix);
      const html = renderCertificateDocument({ template: tpl, rowData, mapping, settings, certNumber });
      const pdf = await htmlToPdfBuffer(html);
      const reg = studentValueFromRow(rowData, mapping, "register_number", settings);
      const fname = `${tpl.name.replace(/\s+/g, "")}_${safeFileName(name)}_${safeFileName(reg)}.pdf`;
      archive.append(pdf, { name: fname });
      done++;
    } catch (err) {
      console.error(err);
      failed++;
      errors.push(`Certificate generation failed for ${name}: unexpected server error.`);
    }
  }

  const summary = `${studentIds.length} requested\n${done} generated successfully\n${failed} failed\n\n${errors.join("\n")}`;
  archive.append(summary, { name: "generation_report.txt" });

  await dbRun(
    `INSERT INTO activity_log (kind, template_name, student_name, register_number, count) VALUES ('bulk', ?, NULL, NULL, ?)`,
    [tpl.name, done]
  );

  await archive.finalize();
});

router.get("/activity", requireAuth, async (req, res) => {
  const rows = await dbAll("SELECT * FROM activity_log ORDER BY id DESC LIMIT 20");
  res.json(rows);
});

export default router;
