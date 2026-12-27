export const API_BASE = (import.meta.env.VITE_BACKEND_URL || '').replace(/\/+$/, '');

export async function apiFetch(path, options = {}, token) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const json = await res.json().catch(() => ({}));

  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return (json && typeof json === 'object' && 'data' in json) ? json.data : json;
}

export const getToken  = () => localStorage.getItem('tg_token');
export const setToken  = (t) => localStorage.setItem('tg_token', t);
export const clearToken = () => localStorage.removeItem('tg_token');
