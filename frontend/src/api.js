const API_BASE = "http://localhost:8000";

async function handle(res) {
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function apiGet(path) {
  return handle(await fetch(`${API_BASE}${path}`));
}

export async function apiPost(path, body) {
  return handle(await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));
}

export async function apiPut(path, body) {
  return handle(await fetch(`${API_BASE}${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));
}

export async function apiDelete(path) {
  return handle(await fetch(`${API_BASE}${path}`, { method: "DELETE" }));
}

export function drawioUrl(projectId) {
  return `${API_BASE}/projects/${projectId}/drawio`;
}
