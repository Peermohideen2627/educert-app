import { useEffect, useRef, useState } from "react";
import { apiGet, apiUpload, apiPut, apiDelete } from "../lib/api";
import { Card, Btn, EmptyState, Banner } from "../components/ui";
import { useAppStore } from "../store/appStore";
import type { Batch } from "../lib/types";

export default function BatchesPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [batchName, setBatchName] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const currentBatch = useAppStore((s) => s.currentBatch);
  const setCurrentBatch = useAppStore((s) => s.setCurrentBatch);

  function load() {
    apiGet("/batches").then(setBatches).catch((e) => setError(e.message));
  }
  useEffect(load, []);

  async function handleFile(file: File) {
    if (!/\.(xlsx|xls)$/i.test(file.name)) {
      setError("Please upload a .xlsx or .xls file.");
      return;
    }
    const name = batchName.trim() || file.name.replace(/\.(xlsx|xls)$/i, "");
    setError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("name", name);
      fd.append("file", file);
      const batch = await apiUpload("/batches", fd);
      setBatchName("");
      load();
      setCurrentBatch(batch);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  }

  async function rename(b: Batch) {
    const name = prompt("Rename batch", b.name);
    if (!name || !name.trim()) return;
    await apiPut(`/batches/${b.id}/rename`, { name: name.trim() });
    load();
  }

  async function remove(b: Batch) {
    if (!confirm(`Delete "${b.name}" and all ${b.student_count} students in it? This cannot be undone.`)) return;
    await apiDelete(`/batches/${b.id}`);
    if (currentBatch?.id === b.id) setCurrentBatch(null);
    load();
  }

  return (
    <div>
      <h1 className="font-serif text-2xl mb-1">Excel Batches</h1>
      <p className="text-gray-500 text-sm mb-6">
        Each upload is saved permanently as a named batch — you won't need to re-upload it. Switch between batches any time.
      </p>

      {error && <div className="mb-4"><Banner tone="bad">{error}</Banner></div>}

      <Card className="mb-6">
        <div className="text-sm font-bold mb-3">Upload a new batch</div>
        <input
          type="text"
          placeholder='Batch name (e.g. "2026 Batch")'
          value={batchName}
          onChange={(e) => setBatchName(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-3"
        />
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
          }}
          onClick={() => fileRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer ${
            dragOver ? "border-gold bg-[#fffdf5]" : "border-gray-300 bg-white"
          }`}
        >
          <div className="text-3xl mb-2">⬆</div>
          <div className="text-sm font-semibold mb-1">{uploading ? "Uploading & parsing…" : "Drag & drop your Excel file here"}</div>
          <div className="text-xs text-gray-500">or click to browse · .xlsx / .xls</div>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </div>
      </Card>

      <div className="text-sm font-bold mb-3">Saved batches</div>
      {batches.length === 0 ? (
        <Card><EmptyState icon="📄">No batches uploaded yet.</EmptyState></Card>
      ) : (
        <div className="space-y-3">
          {batches.map((b) => (
            <Card key={b.id} className={`flex items-center justify-between ${currentBatch?.id === b.id ? "border-navy ring-1 ring-navy/20" : ""}`}>
              <div>
                <div className="font-bold text-sm flex items-center gap-2">
                  {b.name}
                  {currentBatch?.id === b.id && <span className="text-[10px] bg-navy text-white px-2 py-0.5 rounded-full">ACTIVE</span>}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {b.student_count} students · from {b.source_filename} · uploaded {new Date(b.created_at).toLocaleDateString()}
                </div>
              </div>
              <div className="flex gap-2">
                <Btn size="sm" variant={currentBatch?.id === b.id ? "outline" : "primary"} onClick={() => setCurrentBatch(b)}>
                  {currentBatch?.id === b.id ? "Selected" : "Use this batch"}
                </Btn>
                <Btn size="sm" variant="outline" onClick={() => rename(b)}>Rename</Btn>
                <Btn size="sm" variant="danger" onClick={() => remove(b)}>Delete</Btn>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
