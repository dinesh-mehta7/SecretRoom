// Centralized config + helpers for talking to the AnonSecure backend
// (see /anonsecure-backend). This is the ONLY place the base URL is
// defined - configure it via the REACT_APP_API_URL env var (see .env).
export const API_URL = process.env.REACT_APP_API_URL || 'https://secret-room-beryl.vercel.app/';

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
  } catch (networkErr) {
    // fetch() itself throws for network-level failures (server down,
    // CORS block, DNS failure, offline, etc) - give that a friendlier message.
    throw new Error('Could not reach the server. Is it running?');
  }

  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    // Some responses (e.g. 204s) may not have a JSON body - that's fine.
  }

  if (!res.ok) {
    const message = (data && data.error) || `Request failed with status ${res.status}`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body || {}) }),
  del: (path) => request(path, { method: 'DELETE' })
};
