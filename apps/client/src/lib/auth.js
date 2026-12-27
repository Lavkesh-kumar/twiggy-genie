import { apiFetch, setToken } from './api';

export async function login(email, password) {
  const data = await apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  setToken(data.token);
  return data.token;
}

export async function signup(payload) {
  const data = await apiFetch('/api/auth/signup', { method: 'POST', body: JSON.stringify(payload) });
  setToken(data.token);
  return data.token;
}

export function logout() {
  localStorage.removeItem('tg_token');
}
