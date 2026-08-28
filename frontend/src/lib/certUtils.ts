import { APP_FIELDS } from "./types";
import type { Settings } from "./types";

function normDate(v: any) {
  if (!v) return "";
  if (typeof v === "string") {
    const iso = v.match(/^\d{4}-\d{2}-\d{2}T/);
    const d = iso ? new Date(v) : (() => {
      const m = v.trim().match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
      if (m) {
        let [, a, b, y] = m;
        if (y.length === 2) y = "20" + y;
        return new Date(+y, +b - 1, +a);
      }
      return null;
    })();
    if (d && !isNaN(d.getTime())) return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    return v;
  }
  return String(v);
}

export function studentValue(row: any, mapping: Record<string, string>, key: string, settings?: Settings | null) {
  if (key === "institution_name") {
    const mapped = mapping.institution_name;
    if (mapped && row[mapped]) return row[mapped];
    return settings?.institution_name || "";
  }
  const col = mapping[key];
  if (!col) return "";
  const v = row[col];
  if (key === "dob") return normDate(v);
  if (key === "attendance" && typeof v === "number") return v <= 1 ? (v * 100).toFixed(0) + "%" : v + "%";
  return v == null ? "" : String(v);
}

export function missingRequired(requiredFields: string[], row: any, mapping: Record<string, string>, settings?: Settings | null) {
  return requiredFields.filter((k) => !studentValue(row, mapping, k, settings));
}

export function renderPreviewBody(body: string, row: any, mapping: Record<string, string>, settings?: Settings | null) {
  let out = body;
  for (const f of APP_FIELDS) {
    const val = studentValue(row, mapping, f.key, settings);
    out = out.replaceAll(`{{${f.key}}}`, val || "＿＿＿＿＿＿＿＿＿＿");
  }
  out = out.replaceAll("{{current_date}}", new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }));
  out = out.replaceAll("{{place}}", settings?.address || "");
  return out;
}
