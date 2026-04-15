import { API_URL } from '../config';

function authHeaders(token) {
  const h = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

/** Spring Security / Boot costumam usar "error" ou "message"; evita Error com mensagem vazia. */
function errorMessageFromResponse(text, res) {
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    /* ignore */
  }
  if (parsed && typeof parsed === 'object') {
    if (typeof parsed.message === 'string' && parsed.message.trim()) return parsed.message.trim();
    if (typeof parsed.error === 'string' && parsed.error.trim()) return parsed.error.trim();
    if (Array.isArray(parsed.errors) && parsed.errors.length) {
      const parts = parsed.errors
        .map((e) => (typeof e === 'string' ? e : e?.defaultMessage || e?.message || ''))
        .filter(Boolean);
      if (parts.length) return parts.join(' ');
    }
    if (Array.isArray(parsed.violations) && parsed.violations.length) {
      const v0 = parsed.violations[0];
      if (v0 && typeof v0.message === 'string' && v0.message.trim()) return v0.message.trim();
    }
  }
  if (typeof text === 'string' && text.trim() && text.length < 400 && !text.trim().startsWith('<')) {
    return text.trim();
  }
  const st = (res.statusText && res.statusText.trim()) || '';
  if (st) return `${res.status} ${st}`;
  if (res.status) return `Erro HTTP ${res.status}`;
  return 'Falha na comunicação com o servidor.';
}

export async function apiGet(path, token) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(errorMessageFromResponse(text, res));
  }
  if (res.status === 204) return null;
  if (!text) return null;
  return JSON.parse(text);
}

/** GET binário (ex.: PDF) com Bearer; devolve Blob. */
export async function apiDownloadBlob(path, token) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(errorMessageFromResponse(text, res));
  }
  return res.blob();
}

export async function apiPost(path, body, token) {
  const headers = { ...authHeaders(token) };
  const init = {
    method: 'POST',
    headers,
    body: body == null ? undefined : JSON.stringify(body),
  };
  if (body == null) {
    delete headers['Content-Type'];
  }
  const res = await fetch(`${API_URL}${path}`, init);
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new Error(errorMessageFromResponse(text, res));
  }
  return data;
}

export async function apiPatch(path, body, token) {
  const headers = { ...authHeaders(token) };
  const res = await fetch(`${API_URL}${path}`, {
    method: 'PATCH',
    headers,
    body: body == null ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new Error(errorMessageFromResponse(text, res));
  }
  return data;
}

export async function apiPut(path, body, token) {
  const headers = { ...authHeaders(token) };
  const res = await fetch(`${API_URL}${path}`, {
    method: 'PUT',
    headers,
    body: body == null ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new Error(errorMessageFromResponse(text, res));
  }
  return data;
}

export async function apiDelete(path, token) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(`${API_URL}${path}`, {
    method: 'DELETE',
    headers,
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new Error(errorMessageFromResponse(text, res));
  }
  return data;
}

export async function registerUser(payload) {
  return apiPost('/api/auth/register', payload, null);
}

export async function loginUser(payload) {
  return apiPost('/api/auth/login', payload, null);
}
