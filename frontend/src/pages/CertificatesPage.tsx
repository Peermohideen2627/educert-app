import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet, apiDownload, triggerDownload } from "../lib/api";
import { Card, Btn, EmptyState, Banner } from "../components/ui";
import CertificatePreview from "../components/CertificatePreview";
import { useAppStore } from "../store/appStore";
import { APP_FIELDS, fieldLabel, type Template, type Settings, type Student } from "../lib/types";
import { studentValue, missingRequired } from "../lib/certUtils";

export default function CertificatesPage() {
  const currentBatch = useAppStore((s) => s.currentBatch);
  const selectedTemplateId = useAppStore((s) => s.selectedTemplateId);
  const setSelectedTemplateId = useAppStore((s) => s.setSelectedTemplateId);
  const selectedStudentId = useAppStore((s) => s.selectedStudentId);

  const [templates, setTemplates] = useState<Template[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "warn" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    apiGet("/templates").then(setTemplates);
    apiGet("/settings").then(setSettings);
  }, []);

  useEffect(() => {
    if (selectedStudentId) apiGet(`/students/${selectedStudentId}`).then(setStudent).catch(() => setStudent(null));
    else setStudent(null);
  }, [selectedStudentId]);

  const template = templates.find((t) => t.id === selectedTemplateId);
  const mapping = currentBatch?.mapping || {};
  const missing = template && student ? missingRequired(template.required_fields, student, mapping, settings) : [];

  async function download() {
    if (!currentBatch || !template || !student) return;
    setBusy("download");
    setMsg(null);
    try {
      const { blob, filename } = await apiDownload("/certificates/generate", {
        templateId: template.id,
        batchId: currentBatch.id,
        studentId: student.id,
      });
      triggerDownload(blob, filename);
      setMsg({ tone: "ok", text: `Downloaded ${filename}` });
    } catch (e: any) {
      setMsg({ tone: "bad", text: e.message });
    } finally {
      setBusy(null);
    }
  }

  async function printCert() {
    if (!currentBatch || !template || !student) return;
    setBusy("print");
    setMsg(null);
    try {
      const { blob } = await apiDownload("/certificates/generate", {
        templateId: template.id,
        batchId: currentBatch.id,
        studentId: student.id,
      });
      const url = URL.createObjectURL(blob);
      const w = window.open(url, "_blank");
      w?.addEventListener("load", () => w.print());
    } catch (e: any) {
      setMsg({ tone: "bad", text: e.message });
    } finally {
      setBusy(null);
    }
  }

  async function share() {
    if (!currentBatch || !template || !student) return;
    setBusy("share");
    setMsg(null);
    try {
      const { blob, filename } = await apiDownload("/certificates/generate", {
        templateId: template.id,
        batchId: currentBatch.id,
        studentId: student.id,
      });
      const file = new File([blob], filename, { type: "application/pdf" });
      if ((navigator as any).canShare && (navigator as any).canShare({ files: [file] })) {
        await (navigator as any).share({ files: [file], title: filename });
        setMsg({ tone: "ok", text: `Shared ${filename}` });
      } else {
        triggerDownload(blob, filename);
        setMsg({ tone: "warn", text: `Native sharing isn't available here, so ${filename} was downloaded instead — share it manually via WhatsApp, email, or Drive.` });
      }
    } catch (e: any) {
      if (e?.name !== "AbortError") setMsg({ tone: "bad", text: e.message });
    } finally {
      setBusy(null);
    }
  }

  if (!currentBatch) {
    return (
      <div>
        <h1 className="font-serif text-2xl mb-4">Certificates</h1>
        <Card><EmptyState icon="📄">No batch selected. <Link to="/batches" className="text-navy underline font-semibold">Choose a batch →</Link></EmptyState></Card>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-serif text-2xl mb-6">Generate Certificate</h1>
      <div className="grid grid-cols-2 gap-6 items-start max-lg:grid-cols-1">
        <div>
          <div className="text-sm font-bold mb-2">1. Certificate type</div>
          <select
            value={selectedTemplateId}
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            {templates.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>

          <div className="text-sm font-bold mt-6 mb-2">2. Student</div>
          {!student ? (
            <Card>
              <EmptyState icon="👥">
                No student selected yet.
                <div className="mt-3"><Link to="/students"><Btn>Search & select a student</Btn></Link></div>
              </EmptyState>
            </Card>
          ) : (
            <Card>
              {APP_FIELDS.map((f) => {
                const v = studentValue(student, mapping, f.key, settings);
                return (
                  <div key={f.key} className="flex justify-between py-1 text-sm">
                    <span className="text-gray-500">{f.label}</span>
                    <strong>{v || <span className="text-gray-400">(not mapped)</span>}</strong>
                  </div>
                );
              })}
              <Link to="/students"><Btn size="sm" variant="outline" className="mt-3">Change student</Btn></Link>
              {missing.length > 0 && (
                <div className="mt-3">
                  <Banner tone="warn">
                    {missing.map((m) => `⚠️ ${fieldLabel(m)} is required for this certificate but is missing or unmapped.`).join(" ")}
                  </Banner>
                </div>
              )}
            </Card>
          )}
        </div>

        <div>
          <div className="text-sm font-bold mb-2">3. Preview</div>
          {student && template ? (
            <>
              <div className="bg-[#e9eaee] rounded-xl p-6 flex justify-center overflow-hidden">
                <div style={{ transform: "scale(0.72)", transformOrigin: "top center", marginBottom: -140 }}>
                  <div style={{ width: 620 }}>
                    <CertificatePreview templateName={template.name} body={template.body} row={student} mapping={mapping} settings={settings} />
                  </div>
                </div>
              </div>
              <div className="flex gap-3 mt-5">
                <Btn onClick={download} disabled={!!missing.length || busy === "download"}>{busy === "download" ? "Generating…" : "⬇ Download PDF"}</Btn>
                <Btn variant="outline" onClick={printCert} disabled={!!missing.length || busy === "print"}>🖨 Print</Btn>
                <Btn variant="outline" onClick={share} disabled={!!missing.length || busy === "share"}>↗ Share</Btn>
              </div>
              {msg && <div className="mt-3"><Banner tone={msg.tone}>{msg.text}</Banner></div>}
            </>
          ) : (
            <Card><EmptyState icon="🎓">Select a student to see the certificate preview.</EmptyState></Card>
          )}
        </div>
      </div>
    </div>
  );
}
