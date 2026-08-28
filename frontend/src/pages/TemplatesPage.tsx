import { useEffect, useRef, useState } from "react";
import { apiGet, apiPut, apiPost, apiDelete } from "../lib/api";
import { Card, Btn, Banner } from "../components/ui";
import CertificatePreview from "../components/CertificatePreview";
import { APP_FIELDS } from "../lib/types";
import type { Template, Settings } from "../lib/types";

const SAMPLE_MAPPING: Record<string, string> = Object.fromEntries(APP_FIELDS.map((f) => [f.key, f.key]));
const SAMPLE_ROW = {
  student_name: "John Doe",
  father_name: "Richard Doe",
  mother_name: "Mary Doe",
  register_number: "CSE001",
  roll_number: "01",
  dob: "12 August 2003",
  gender: "Male",
  department: "Computer Science Engineering",
  course: "B.E Computer Science Engineering",
  academic_year: "4th Year",
  contact_number: "9876543210",
  address: "Tirunelveli",
  attendance: "92%",
  institution_name: "ABC College",
};

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selected, setSelected] = useState<Template | null>(null);
  const [body, setBody] = useState("");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [creating, setCreating] = useState(false);
  const [newTpl, setNewTpl] = useState({ id: "", name: "", cert_code: "CUST" });
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function load() {
    apiGet("/templates").then((ts) => {
      setTemplates(ts);
      if (!selected && ts.length) pick(ts[0]);
    });
  }
  useEffect(() => { load(); apiGet("/settings").then(setSettings); }, []);

  function pick(t: Template) {
    setSelected(t);
    setBody(t.body);
    setMsg(null);
  }

  function insertVar(v: string) {
    const ta = textareaRef.current;
    if (!ta) return;
    const pos = ta.selectionStart;
    const next = body.slice(0, pos) + v + body.slice(pos);
    setBody(next);
    setTimeout(() => ta.focus(), 0);
  }

  async function save() {
    if (!selected) return;
    try {
      const updated = await apiPut(`/templates/${selected.id}`, { body });
      setMsg({ tone: "ok", text: "Template saved." });
      setTemplates((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSelected(updated);
    } catch (e: any) {
      setMsg({ tone: "bad", text: e.message });
    }
  }

  function resetToBuiltin() {
    // reload from server (discards local edits)
    apiGet("/templates").then((ts) => {
      const t = ts.find((x: Template) => x.id === selected?.id);
      if (t) { setBody(t.body); setSelected(t); }
    });
  }

  async function createTemplate() {
    if (!newTpl.id.trim() || !newTpl.name.trim()) return;
    try {
      const created = await apiPost("/templates", {
        id: newTpl.id.trim().toLowerCase().replace(/\s+/g, "_"),
        name: newTpl.name.trim(),
        description: "Custom certificate template",
        cert_code: newTpl.cert_code.trim() || "CUST",
        required_fields: ["student_name"],
        body: "This is to certify that {{student_name}} ...",
      });
      setCreating(false);
      setNewTpl({ id: "", name: "", cert_code: "CUST" });
      load();
      pick(created);
    } catch (e: any) {
      setMsg({ tone: "bad", text: e.message });
    }
  }

  async function deleteTemplate(t: Template) {
    if (!confirm(`Delete template "${t.name}"?`)) return;
    try {
      await apiDelete(`/templates/${t.id}`);
      load();
      setSelected(null);
    } catch (e: any) {
      setMsg({ tone: "bad", text: e.message });
    }
  }

  return (
    <div>
      <h1 className="font-serif text-2xl mb-1">Templates</h1>
      <p className="text-gray-500 text-sm mb-6">Edit wording — placeholders fill in automatically per student. Paper size: A4 landscape.</p>

      <div className="grid grid-cols-3 gap-4 mb-6 max-lg:grid-cols-1">
        {templates.map((t) => (
          <div
            key={t.id}
            onClick={() => pick(t)}
            className={`border rounded-lg p-4 cursor-pointer bg-white ${selected?.id === t.id ? "border-navy ring-1 ring-navy/20" : "border-gray-200"}`}
          >
            <div className="font-bold text-sm flex justify-between">
              {t.name}
              {!t.is_builtin && <span className="text-[10px] text-gray-400">custom</span>}
            </div>
            <div className="text-xs text-gray-500 mt-1">{t.description}</div>
          </div>
        ))}
        <div
          onClick={() => setCreating(true)}
          className="border border-dashed rounded-lg p-4 cursor-pointer flex items-center justify-center text-sm text-gray-500 hover:border-navy hover:text-navy"
        >
          + New template
        </div>
      </div>

      {creating && (
        <Card className="mb-6">
          <div className="text-sm font-bold mb-3">New template</div>
          <div className="grid grid-cols-3 gap-3">
            <input placeholder="id (e.g. transfer_cert)" value={newTpl.id} onChange={(e) => setNewTpl({ ...newTpl, id: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm" />
            <input placeholder="Display name" value={newTpl.name} onChange={(e) => setNewTpl({ ...newTpl, name: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm" />
            <input placeholder="Cert code (e.g. TC)" value={newTpl.cert_code} onChange={(e) => setNewTpl({ ...newTpl, cert_code: e.target.value })} className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm" />
          </div>
          <div className="flex gap-2 mt-3">
            <Btn size="sm" onClick={createTemplate}>Create</Btn>
            <Btn size="sm" variant="outline" onClick={() => setCreating(false)}>Cancel</Btn>
          </div>
        </Card>
      )}

      {selected && (
        <>
          <div className="text-sm font-bold mb-3">Editing: {selected.name}</div>
          <div className="grid grid-cols-2 gap-6 items-start max-lg:grid-cols-1">
            <Card>
              <div className="text-xs text-gray-500 mb-2">Insert a field:</div>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {APP_FIELDS.map((f) => (
                  <button key={f.key} onClick={() => insertVar(`{{${f.key}}}`)} className="text-[11px] font-mono bg-gray-100 border border-gray-200 rounded px-2 py-1 hover:bg-amber-100">
                    {`{{${f.key}}}`}
                  </button>
                ))}
                <button onClick={() => insertVar("{{current_date}}")} className="text-[11px] font-mono bg-gray-100 border border-gray-200 rounded px-2 py-1 hover:bg-amber-100">{"{{current_date}}"}</button>
                <button onClick={() => insertVar("{{place}}")} className="text-[11px] font-mono bg-gray-100 border border-gray-200 rounded px-2 py-1 hover:bg-amber-100">{"{{place}}"}</button>
              </div>
              <textarea
                ref={textareaRef}
                rows={10}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono"
              />
              <div className="flex gap-2 mt-3">
                <Btn size="sm" onClick={save}>Save template text</Btn>
                <Btn size="sm" variant="outline" onClick={resetToBuiltin}>Reset edits</Btn>
                {!selected.is_builtin && <Btn size="sm" variant="danger" onClick={() => deleteTemplate(selected)}>Delete</Btn>}
              </div>
              {msg && <div className="mt-3"><Banner tone={msg.tone}>{msg.text}</Banner></div>}
              <p className="text-[11px] text-gray-400 mt-3">
                Full drag-and-drop layout editing (custom positioning, borders) is simplified to a wording editor in this build.
              </p>
            </Card>
            <div>
              <div className="text-xs text-gray-500 mb-2">Preview with sample data</div>
              <div className="bg-[#e9eaee] rounded-xl p-6 flex justify-center overflow-hidden">
                <div style={{ transform: "scale(0.68)", transformOrigin: "top center", marginBottom: -150 }}>
                  <div style={{ width: 620 }}>
                    <CertificatePreview templateName={selected.name} body={body} row={SAMPLE_ROW} mapping={SAMPLE_MAPPING} settings={settings} certNumber="SAMPLE-0000" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
