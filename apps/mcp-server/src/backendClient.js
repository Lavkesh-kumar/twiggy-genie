const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

async function request(method, path, token, body) {
  const res = await fetch(`${BACKEND_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let json;
  try { json = await res.json(); } catch { json = {}; }

  if (!res.ok) {
    const err = new Error(json.error || json.message || `HTTP ${res.status}`);
    err.statusCode = res.status;
    err.body = json;
    throw err;
  }

  return (json && typeof json === 'object' && 'data' in json) ? json.data : json;
}

module.exports = {
  backend: {
    get:    (path, token) => request('GET', path, token),
    post:   (path, token, body) => request('POST', path, token, body),
    delete: (path, token) => request('DELETE', path, token),
  },
};
