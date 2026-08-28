import type { Settings } from "../lib/types";
import { renderPreviewBody } from "../lib/certUtils";

export default function CertificatePreview({
  templateName,
  body,
  row,
  mapping,
  settings,
  certNumber = "(assigned on generate)",
}: {
  templateName: string;
  body: string;
  row: any;
  mapping: Record<string, string>;
  settings?: Settings | null;
  certNumber?: string;
}) {
  const instName = mapping.institution_name && row[mapping.institution_name] ? row[mapping.institution_name] : settings?.institution_name || "Institution Name";
  const rendered = renderPreviewBody(body, row, mapping, settings);
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="certificate-shell p-9 relative" style={{ minHeight: 420 }}>
      {settings?.logo_data && <img src={settings.logo_data} className="absolute top-6 left-8 h-10" />}
      <div className="text-center text-[11px] tracking-widest uppercase text-gray-500 font-sans font-semibold">{instName}</div>
      <div className="text-center text-2xl font-bold my-3 text-navy tracking-wide">{templateName.toUpperCase()}</div>
      <div className="text-[14px] leading-8 text-justify whitespace-pre-line">{rendered}</div>
      <div className="flex justify-between mt-7 font-sans text-[11px] text-gray-500">
        <span>Certificate No: {certNumber}</span>
        <span>Date: {today}</span>
      </div>
      <div className="flex justify-between mt-12 font-sans text-[11px] text-center">
        <div className="min-w-[140px] border-t border-gray-800 pt-1.5">{settings?.principal_name || "Principal"}</div>
        <div className="min-w-[140px] border-t border-gray-800 pt-1.5">{settings?.authorized_name || "Authorized Signatory"}</div>
      </div>
      <div className="absolute bottom-8 right-8 w-14 h-14 rounded-full border-2 border-dashed border-gold flex items-center justify-center text-[8px] text-gold font-bold text-center font-sans">
        OFFICIAL<br />SEAL
      </div>
    </div>
  );
}
