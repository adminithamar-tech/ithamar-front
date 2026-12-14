/* Conexión con el backend. VITE_API_URL vacío = misma dirección del sitio (o proxy de Vite en desarrollo). */
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const apiUrl = (ruta) => API_URL + ruta;

export class ApiError extends Error {
  constructor(mensaje, status) { super(mensaje); this.status = status; }
}

export async function api(ruta, { method = 'GET', body } = {}) {
  let r;
  try {
    r = await fetch(apiUrl(ruta), {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('No pudimos conectar con el servidor. Revisa tu conexión e intenta de nuevo.', 0);
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(j.error || 'No pudimos completar la solicitud. Intenta de nuevo.', r.status);
  return j;
}

/* Imágenes: las subidas desde el panel vienen del backend (/api/img/...); las demás son del sitio (public/img). */
export function imgSrc(p) {
  if (!p) return '';
  if (/^https?:\/\//.test(p)) return p;
  if (p.startsWith('/api/')) return API_URL + p;
  return p.startsWith('/') ? p : '/' + p;
}

/* Medición anónima: sin cookies ni datos personales. */
export function ev(tipo, detalle = '') {
  try {
    fetch(apiUrl('/api/evento'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo, detalle }), keepalive: true }).catch(() => {});
  } catch { /* sin conexión: no es crítico */ }
}
