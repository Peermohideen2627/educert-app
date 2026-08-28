import { useEffect, useRef, useState } from "react";
import { apiGet, apiPut } from "../lib/api";
import { Card, Btn, Banner } from "../components/ui";
import type { Settings } from "../lib/types";

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const sigRef = useRef<HTMLInputElement>(null);
  const sealRef = useRef<HTMLInputElement>(null);

  useEffect(() => { apiGet("/settings").then(setSettings); }, []);

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((s) => (s ? { ...s, [key]: value } : s));
  }

  async function handleImage(file: File, key: "logo_data" | "principal_sig_data" | "seal_data") {
    const dataUrl = await fileToDataUrl(file);
    update(key, dataUrl as any);
  }

  async function save() {
    if (!settings) return;
    setSaving(true);
    setMsg(null);
    try {
      const updated = await apiPut("/settings", settings);
      setSettings(updated);
      setMsg("Settings saved.");
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (!settings) return null;

  return (
    <div>
      <h1 className="font-serif text-2xl mb-1">Institution Settings</h1>
      <p className="text-gray-500 text-sm mb-6">Used automatically inside every certificate template.</p>

      <div className="grid grid-cols-2 gap-6 max-lg:grid-cols-1">
        <Card>
          <Field label="Institution Name"><input className="in" value={settings.institution_name} onChange={(e) => update("institution_name", e.target.value)} /></Field>
          <Field label="Address"><input className="in" value={settings.address} onChange={(e) => update("address", e.target.value)} /></Field>
          <Field label="Phone Number"><input className="in" value={settings.phone} onChange={(e) => update("phone", e.target.value)} /></Field>
          <Field label="Email"><input className="in" value={settings.email} onChange={(e) => update("email", e.target.value)} /></Field>
          <Field label="Website"><input className="in" value={settings.website} onChange={(e) => update("website", e.target.value)} /></Field>
          <Field label="Certificate number prefix"><input className="in" value={settings.cert_prefix} onChange={(e) => update("cert_prefix", e.target.value)} /></Field>
        </Card>
        <Card>
          <Field label="Principal Name"><input className="in" value={settings.principal_name} onChange={(e) => update("principal_name", e.target.value)} /></Field>
          <Field label="Authorized Person"><input className="in" value={settings.authorized_name} onChange={(e) => update("authorized_name", e.target.value)} /></Field>

          <div className="mb-3.5">
            <label className="block text-xs font-semibold mb-1.5">Institution Logo</label>
            <div onClick={() => logoRef.current?.click()} className="w-[70px] h-[70px] border border-dashed border-gray-300 rounded-lg flex items-center justify-center overflow-hidden bg-gray-50 text-[10px] text-gray-500 cursor-pointer">
              {settings.logo_data ? <img src={settings.logo_data} className="w-full h-full object-contain" /> : "Click to upload"}
            </div>
            <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleImage(e.target.files[0], "logo_data")} />
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-xs font-semibold mb-1.5">Principal Signature</label>
              <div onClick={() => sigRef.current?.click()} className="w-[70px] h-[70px] border border-dashed border-gray-300 rounded-lg flex items-center justify-center overflow-hidden bg-gray-50 text-[10px] text-gray-500 cursor-pointer">
                {settings.principal_sig_data ? <img src={settings.principal_sig_data} className="w-full h-full object-contain" /> : "Upload"}
              </div>
              <input ref={sigRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleImage(e.target.files[0], "principal_sig_data")} />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold mb-1.5">Official Seal</label>
              <div onClick={() => sealRef.current?.click()} className="w-[70px] h-[70px] border border-dashed border-gray-300 rounded-lg flex items-center justify-center overflow-hidden bg-gray-50 text-[10px] text-gray-500 cursor-pointer">
                {settings.seal_data ? <img src={settings.seal_data} className="w-full h-full object-contain" /> : "Upload"}
              </div>
              <input ref={sealRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleImage(e.target.files[0], "seal_data")} />
            </div>
          </div>
        </Card>
      </div>

      <Btn className="mt-5" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save settings"}</Btn>
      {msg && <div className="mt-3 max-w-md"><Banner tone="ok">{msg}</Banner></div>}

      <style>{`.in { width:100%; border:1px solid #d1d5db; border-radius:8px; padding:8px 10px; font-size:13px; }`}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3.5">
      <label className="block text-xs font-semibold mb-1.5">{label}</label>
      {children}
    </div>
  );
}
