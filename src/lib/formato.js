export const DN = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const MN = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** Precio para el sitio: "$ 38.000" (vacío si no hay). */
export const clp = (n) => (n || n === 0 ? '$ ' + Number(n).toLocaleString('es-CL') : '');
/** Precio para el panel: "$38.000" o "—". */
export const clpA = (n) => (n ? '$' + Number(n).toLocaleString('es-CL') : '—');
export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const hoyLocal = () => isoLocal(new Date());
export const fmtD = (f) => { const [y, m, d] = f.split('-').map(Number); const dt = new Date(y, m - 1, d); return `${DN[dt.getDay()]} ${d} ${MN[m - 1]}`; };
export const fmtT = (iso) => { const d = new Date(iso); return d.toLocaleDateString('es-CL', { day: '2-digit', month: 'short' }) + ' ' + d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }); };
export const waUrl = (numero, texto) => `https://wa.me/${numero}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
