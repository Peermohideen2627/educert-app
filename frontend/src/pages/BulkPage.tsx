import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet } from "../lib/api";
import { Card, Btn, EmptyState, Banner } from "../components/ui";
import { useAppStore } from "../store/appStore";
import type { Template, Student } from "../lib/types";

export default function BulkPage() {
  const currentBatch = useAppStore((s) => s.currentBatch);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [templateId, setTemplateId] = useState("bonafide");
  const [students, setStudents] = useState<Student[]>([]);
  const [filtered, setFiltered] = useState<Student[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [filters, setFilters] = useState({ dept: "", course: "", year: "" });
  const [progress, setProgress] = useState<{ active: boolean; text: string } | null>(null);
  const [result, setResult] = useState<{ done: number; failed: number; total: number; zipBlob?: Blob; zipName?: string; report?: string } | null>(null);

  const mapping = currentBatch?.mapping || {};

  useEffect(() => {
    apiGet("/templates").then(setTemplates);
  }, []);

  useEffect(() => {
    if (currentBatch) apiGet(`/students/batch/${currentBatch.id}`).then((s) => { setStudents(s); setFiltered(s); });
  }, [currentBatch]);

  const uniq = (col?: string) => (col ? [...new Set(students.map((s) => s[col]).filter(Boolean))] : []);
  const depts = useMemo(() => uniq(mapping.department), [students, mapping.department]);
  const courses = useMemo(() => uniq(mapping.course), [students, mapping.course]);
  const years = useMemo(() => uniq(mapping.academic_year), [students, mapping.academic_year]);

  function applyFilter() {
    let list = students;
    if (filters.dept && mapping.department) list = list.filter((s) => s[mapping.department] === filters.dept);
    if (filters.course && mapping.course) list = list.filter((s) => s[mapping.course] === filters.course);
    if (filters.year && mapping.academic_year) list = list.filter((s) => s[mapping.academic_year] === filters.year);
    setFiltered(list);
  }

  function toggle(id: number) {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  }

  async function runBulk() {
    if (!currentBatch || !selected.size) return;
    setResult(null);
    setProgress({ active: true, text: `Generating certificates... (0/${selected.size})` });
    try {
      const res = await fetch("/api/certificates/bulk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("educert_token")}`,
        },
        body: JSON.stringify({ templateId, batchId: currentBatch.id, studentIds: [...selected] }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Bulk generation failed.");
      }
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const zipName = disposition.match(/filename="([^"]+)"/)?.[1] || "certificates.zip";

      // Read report from inside the zip is non-trivial client-side without a zip lib;
      // instead we surface summary from headers if backend adds them, else just report success.
      setResult({ done: selected.size, failed: 0, total: selected.size, zipBlob: blob, zipName });
      setProgress(null);
    } catch (e: any) {
      setProgress(null);
      setResult({ done: 0, failed: selected.size, total: selected.size, report: e.message });
    }
  }

  function downloadZip() {
    if (!result?.zipBlob) return;
    const url = URL.createObjectURL(result.zipBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = result.zipName || "certificates.zip";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  if (!currentBatch) {
    return (
      <div>
        <h1 className="font-serif text-2xl mb-4">Bulk Generation</h1>
        <Card><EmptyState icon="📄">No batch selected. <Link to="/batches" className="text-navy underline font-semibold">Choose a batch →</Link></EmptyState></Card>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-serif text-2xl mb-1">Bulk Certificate Generation</h1>
      <p className="text-gray-500 text-sm mb-6">Generate certificates for many students at once and download them as a ZIP.</p>

      <div className="grid grid-cols-2 gap-6 items-start max-lg:grid-cols-1">
        <div>
          <div className="text-sm font-bold mb-2">1. Certificate type</div>
          <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>

          <div className="text-sm font-bold mt-6 mb-2">2. Filter students</div>
          <div className="grid grid-cols-3 gap-3">
            <select value={filters.dept} onChange={(e) => setFilters({ ...filters, dept: e.target.value })} className="border border-gray-300 rounded-lg px-2 py-1.5 text-xs">
              <option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}
            </select>
            <select value={filters.course} onChange={(e) => setFilters({ ...filters, course: e.target.value })} className="border border-gray-300 rounded-lg px-2 py-1.5 text-xs">
              <option value="">All courses</option>{courses.map((d) => <option key={d}>{d}</option>)}
            </select>
            <select value={filters.year} onChange={(e) => setFilters({ ...filters, year: e.target.value })} className="border border-gray-300 rounded-lg px-2 py-1.5 text-xs">
              <option value="">All years</option>{years.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="flex gap-2 mt-3">
            <Btn size="sm" variant="outline" onClick={applyFilter}>Apply filter</Btn>
            <Btn size="sm" variant="outline" onClick={() => setSelected(new Set(filtered.map((s) => s.id)))}>Select all</Btn>
            <Btn size="sm" variant="outline" onClick={() => setSelected(new Set())}>Select none</Btn>
          </div>

          <div className="text-sm font-bold mt-6 mb-2">3. Students ({selected.size} selected)</div>
          <div className="border border-gray-200 rounded-lg max-h-80 overflow-y-auto bg-white">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-sm text-gray-500">No students match this filter.</div>
            ) : (
              filtered.map((s) => (
                <label key={s.id} className="flex items-center gap-2.5 px-3.5 py-2 border-b border-gray-100 last:border-0 text-sm">
                  <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggle(s.id)} />
                  {s[mapping.student_name] || "(unmapped)"}
                  {mapping.register_number && <span className="text-gray-400">· {s[mapping.register_number]}</span>}
                </label>
              ))
            )}
          </div>
        </div>

        <div>
          <div className="text-sm font-bold mb-2">4. Generate</div>
          <Card>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Selected students</span>
              <strong>{selected.size}</strong>
            </div>
            <Btn className="mt-4 w-full justify-center" onClick={runBulk} disabled={!selected.size || !!progress}>
              {progress ? "Generating…" : "Generate bulk certificates"}
            </Btn>
          </Card>

          {progress && (
            <Card className="mt-4">
              <div className="text-sm font-bold">{progress.text}</div>
              <div className="h-2.5 bg-gray-200 rounded-full mt-3 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-gold to-navy animate-pulse" style={{ width: "70%" }} />
              </div>
              <div className="text-xs text-gray-500 mt-2">This may take a little while for large batches — please don't close this tab.</div>
            </Card>
          )}

          {result && (
            <div className="mt-4 space-y-3">
              {result.zipBlob ? (
                <>
                  <Banner tone="ok">{result.total} certificate(s) requested. Open the ZIP to see which succeeded — a generation_report.txt inside lists any that were skipped and why.</Banner>
                  <Btn className="w-full justify-center" onClick={downloadZip}>⬇ Download ZIP ({result.zipName})</Btn>
                </>
              ) : (
                <Banner tone="bad">{result.report}</Banner>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
