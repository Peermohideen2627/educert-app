import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiGet, apiPut } from "../lib/api";
import { Card, Btn, EmptyState, Pill } from "../components/ui";
import { useAppStore } from "../store/appStore";
import { APP_FIELDS, type Student } from "../lib/types";

export default function StudentsPage() {
  const currentBatch = useAppStore((s) => s.currentBatch);
  const setCurrentBatch = useAppStore((s) => s.setCurrentBatch);
  const setSelectedStudentId = useAppStore((s) => s.setSelectedStudentId);
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [showMapping, setShowMapping] = useState(false);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<Student | null>(null);
  const [editFields, setEditFields] = useState<Record<string, string>>({});

  useEffect(() => {
    if (currentBatch) setMapping(currentBatch.mapping);
  }, [currentBatch]);

  function search(q: string) {
    if (!currentBatch) return;
    apiGet(`/students/batch/${currentBatch.id}?q=${encodeURIComponent(q)}`).then(setStudents);
  }
  useEffect(() => {
    if (currentBatch) search(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentBatch]);

  async function saveMapping() {
    if (!currentBatch) return;
    await apiPut(`/batches/${currentBatch.id}/mapping`, { mapping });
    setCurrentBatch({ ...currentBatch, mapping });
    setShowMapping(false);
  }

  function openEdit(s: Student) {
    setEditing(s);
    const fields: Record<string, string> = {};
    (currentBatch?.columns || []).forEach((c) => (fields[c] = s[c] ?? ""));
    setEditFields(fields);
  }

  async function saveEdit() {
    if (!editing) return;
    await apiPut(`/students/${editing.id}`, { fields: editFields });
    setEditing(null);
    search(query);
  }

  if (!currentBatch) {
    return (
      <div>
        <h1 className="font-serif text-2xl mb-4">Students</h1>
        <Card><EmptyState icon="📄">No batch selected. <Link to="/batches" className="text-navy underline font-semibold">Choose a batch →</Link></EmptyState></Card>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <h1 className="font-serif text-2xl">Student Search</h1>
        <Btn size="sm" variant="outline" onClick={() => setShowMapping((v) => !v)}>
          {showMapping ? "Hide column mapping" : "Edit column mapping"}
        </Btn>
      </div>
      <p className="text-gray-500 text-sm mb-5">Searching within: <strong>{currentBatch.name}</strong></p>

      {showMapping && (
        <Card className="mb-6">
          <div className="text-sm font-bold mb-3">Column mapping</div>
          <div className="space-y-2">
            {APP_FIELDS.map((f) => (
              <div key={f.key} className="grid grid-cols-[1fr_20px_1fr_auto] items-center gap-3 text-sm border-b border-gray-100 pb-2">
                <label className="font-semibold">
                  {f.label} {f.required && <span className="text-red-600">*</span>}
                </label>
                <span>→</span>
                <select
                  value={mapping[f.key] || ""}
                  onChange={(e) => setMapping({ ...mapping, [f.key]: e.target.value })}
                  className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                >
                  <option value="">— not mapped —</option>
                  {currentBatch.columns.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                {mapping[f.key] ? <Pill tone="ok">mapped</Pill> : <Pill tone={f.required ? "bad" : "warn"}>{f.required ? "required" : "optional"}</Pill>}
              </div>
            ))}
          </div>
          <Btn className="mt-4" onClick={saveMapping}>Save mapping</Btn>
        </Card>
      )}

      <input
        type="search"
        placeholder="Search by name, register number, roll number or contact number…"
        value={query}
        onChange={(e) => { setQuery(e.target.value); search(e.target.value); }}
        className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm mb-5"
      />

      {students.length === 0 ? (
        <Card><EmptyState icon="🔍">No students found matching your search.</EmptyState></Card>
      ) : (
        <div className="space-y-2.5">
          {students.map((s) => (
            <Card key={s.id} className="flex items-center justify-between !p-4">
              <div>
                <div className="font-bold text-sm">{s[mapping.student_name] || "(name field not mapped)"}</div>
                <div className="text-xs text-gray-500 mt-0.5">
                  {[s[mapping.register_number], s[mapping.department], s[mapping.course], s[mapping.academic_year]].filter(Boolean).join(" · ")}
                </div>
              </div>
              <div className="flex gap-2">
                <Btn size="sm" variant="outline" onClick={() => openEdit(s)}>Edit</Btn>
                <Btn
                  size="sm"
                  onClick={() => { setSelectedStudentId(s.id); navigate("/certificates"); }}
                >
                  Select student →
                </Btn>
              </div>
            </Card>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-6" onClick={() => setEditing(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="font-serif text-lg mb-4">Edit student record</div>
            <div className="space-y-3">
              {currentBatch.columns.map((c) => (
                <div key={c}>
                  <label className="block text-xs font-semibold mb-1">{c}</label>
                  <input
                    type="text"
                    value={editFields[c] ?? ""}
                    onChange={(e) => setEditFields({ ...editFields, [c]: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-5">
              <Btn onClick={saveEdit}>Save changes</Btn>
              <Btn variant="outline" onClick={() => setEditing(null)}>Cancel</Btn>
            </div>
            <p className="text-[11px] text-gray-400 mt-3">This edits the stored record only — it does not modify your original Excel file.</p>
          </div>
        </div>
      )}
    </div>
  );
}
