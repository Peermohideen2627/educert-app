const BASE = "/api";

function getToken() {
  return localStorage.getItem("educert_token");
}

async function request(path: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: Record<string, string> = { ...(options.headers as any) };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && options.body) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (res.status === 401) {
    localStorage.removeItem("educert_token");
    if (!location.pathname.startsWith("/login")) location.href = "/login";
    throw new Error("Session expired");
  }
  return res;
}

async function toError(res: Response) {
  try {
    const data = await res.json();
    return Object.assign(new Error(data.error || "Request failed."), { data });
  } catch {
    return new Error(`Request failed (${res.status}).`);
  }
}

export async function apiGet(path: string) {
  const res = await request(path);
  if (!res.ok) throw await toError(res);
  return res.json();
}

export async function apiPost(path: string, body?: any) {
  const res = await request(path, { method: "POST", body: body !== undefined ? JSON.stringify(body) : undefined });
  if (!res.ok) throw await toError(res);
  return res.json();
}

export async function apiPut(path: string, body?: any) {
  const res = await request(path, { method: "PUT", body: body !== undefined ? JSON.stringify(body) : undefined });
  if (!res.ok) throw await toError(res);
  return res.json();
}

export async function apiDelete(path: string) {
  const res = await request(path, { method: "DELETE" });
  if (!res.ok) throw await toError(res);
  return res.json();
}

export async function apiUpload(path: string, formData: FormData) {
  const res = await request(path, { method: "POST", body: formData });
  if (!res.ok) throw await toError(res);
  return res.json();
}

// For endpoints that return a binary file (PDF / ZIP)
export async function apiDownload(path: string, body: any): Promise<{ blob: Blob; filename: string }> {
  const res = await request(path, { method: "POST", body: JSON.stringify(body) });
  if (!res.ok) throw await toError(res);
  const disposition = res.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : "download";
  const blob = await res.blob();
  return { blob, filename };
}

export function setToken(token: string) {
  localStorage.setItem("educert_token", token);
}
export function clearToken() {
  localStorage.removeItem("educert_token");
}
export function isAuthed() {
  return !!getToken();
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
