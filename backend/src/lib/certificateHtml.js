import { APP_FIELDS, studentValueFromRow } from "./fields.js";

function esc(s) {
  return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function todayLong() {
  return new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/**
 * Renders a full standalone HTML document for a single certificate,
 * ready to be handed to a headless browser for PDF/print output.
 */
export function renderCertificateDocument({ template, rowData, mapping, settings, certNumber }) {
  return buildDoc(template, rowData, mapping, settings, certNumber);
}

function buildDoc(template, rowData, mapping, settings, certNumber) {
  const get = (k) => studentValueFromRow(rowData, mapping, k, settings);
  let raw = template.body;
  for (const f of APP_FIELDS) {
    const val = get(f.key);
    const re = new RegExp(`\\{\\{${f.key}\\}\\}`, "g");
    raw = raw.replace(re, val ? esc(val) : `<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>`);
  }
  raw = raw.replace(/\{\{current_date\}\}/g, todayLong()).replace(/\{\{place\}\}/g, esc(settings?.address || ""));
  const bodyHtml = raw.split("\n").filter((l) => l.trim() !== "" || true).join("<br>");

  const instName = get("institution_name") || "Institution Name";
  const logo = settings?.logo_data ? `<img src="${settings.logo_data}" class="logo">` : "";
  const sig = settings?.principal_sig_data ? `<img src="${settings.principal_sig_data}" class="sig-img">` : "";
  const seal = settings?.seal_data ? `<img src="${settings.seal_data}" class="sig-img">` : "";

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: 'Georgia', 'Times New Roman', serif; color:#1c1f26; }
  .sheet { width: 297mm; height: 210mm; padding: 14mm 18mm; position: relative; background:#faf6ec; }
  .frame { position:absolute; inset: 8mm; border: 1.5pt solid #b8912f; pointer-events:none; }
  .outer { position:absolute; inset: 4mm; border: 3pt solid #182848; pointer-events:none; }
  .logo { position:absolute; top:12mm; left:18mm; height:16mm; }
  .inst { text-align:center; font-family: Arial, sans-serif; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:#5b6472; font-size:13pt; margin-top:4mm;}
  .title { text-align:center; font-weight:700; font-size:26pt; color:#182848; margin: 6mm 0 10mm; letter-spacing:1px;}
  .body { font-size:13.5pt; line-height:1.9; text-align:justify; margin: 0 6mm; }
  .body u { text-decoration: underline; }
  .meta { display:flex; justify-content:space-between; margin: 10mm 6mm 0; font-family: Arial, sans-serif; font-size:10.5pt; color:#5b6472; }
  .signrow { display:flex; justify-content:space-between; margin: 20mm 12mm 0; font-family: Arial, sans-serif; font-size:10.5pt; text-align:center; }
  .signrow .blk { min-width:50mm; }
  .sig-img { height:12mm; display:block; margin: 0 auto 2mm; }
  .signrow .blk .name { border-top:1px solid #1c1f26; padding-top:2mm; }
  .seal { position:absolute; bottom:14mm; right:20mm; width:24mm; height:24mm; border-radius:50%; border:2px dashed #b8912f; display:flex; align-items:center; justify-content:center; font-family:Arial,sans-serif; font-size:7pt; color:#b8912f; font-weight:700; text-align:center; }
</style></head>
<body>
  <div class="sheet">
    <div class="outer"></div><div class="frame"></div>
    ${logo}
    <div class="inst">${esc(instName)}</div>
    <div class="title">${esc(template.name).toUpperCase()}</div>
    <div class="body">${bodyHtml}</div>
    <div class="meta"><span>Certificate No: ${esc(certNumber)}</span><span>Date: ${todayLong()}</span></div>
    <div class="signrow">
      <div class="blk">${sig}<div class="name">${esc(settings?.principal_name || "Principal")}</div></div>
      <div class="blk">${seal}<div class="name">${esc(settings?.authorized_name || "Authorized Signatory")}</div></div>
    </div>
    <div class="seal">OFFICIAL<br>SEAL</div>
  </div>
</body></html>`;
}

export async function nextCertNumber(dbHelpers, templateId, prefix) {
  const { dbGet, dbRun } = dbHelpers;
  const tpl = await dbGet("SELECT * FROM templates WHERE id = ?", [templateId]);
  const num = tpl.cert_counter;
  await dbRun("UPDATE templates SET cert_counter = cert_counter + 1 WHERE id = ?", [templateId]);
  return `${prefix || "CERT"}/${tpl.cert_code}/${new Date().getFullYear()}/${String(num).padStart(5, "0")}`;
}

export function safeFileName(s) {
  return String(s || "student").replace(/[^a-z0-9]+/gi, "");
}
