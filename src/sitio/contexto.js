import { createContext, useContext } from 'react';

export const SitioCtx = createContext(null);
export const useSitio = () => useContext(SitioCtx);

const rango = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i).padStart(2, '0') + ':00');

/* Valores mientras carga /api/site (los reemplaza lo que se edite en el panel). */
export const CFG_INICIAL = {
  whatsapp: '56949064818', whatsappTexto: '+56 9 4906 4818', instagram: 'ithamar.cl', correo: '',
  direccion: 'Capellán Abarzúa 176', comuna: 'Providencia', razonSocial: '', rut: '',
  descuento: 10, promoActiva: true, abonoPct: 10, recargoDomicilio: 5000,
  horarios: rango(9, 20), horariosSabado: rango(9, 13), diasAtencion: [1, 2, 3, 4, 5, 6], diasAnticipacion: 21,
  imagenes: {}, testimonios: [],
};

export const CAT_INICIAL = {
  categorias: [], necesidades: [], complementos: null, politicas: [],
  negocio: { direccion: 'Capellán Abarzúa 176', comuna: 'Providencia', horarioTexto: [['Lunes a viernes', '09:00 – 21:00'], ['Sábado', '09:00 – 14:00'], ['Domingo', 'Cerrado']], mapa: 'https://www.google.com/maps/search/?api=1&query=Capell%C3%A1n+Abarz%C3%BAa+176%2C+Providencia%2C+Santiago' },
};

export const AGENDA_INICIAL = { mode: null, svc: null, opt: null, plan: 'sesion', add: '', date: null, dateTxt: null, w: null, time: null, step: 1 };
export const FORM_INICIAL = { nombre: '', fono: '', mail: '', dir: '', cod: '', nota: '', rec: false, seg: false, pol: false, consent: false };

export const PLANES = { sesion: 'Sesión', pack3: 'Pack 3 sesiones', pack6: 'Pack 6 sesiones' };

export function precioTxt(s) {
  const clp = (n) => (n || n === 0 ? '$ ' + Number(n).toLocaleString('es-CL') : '');
  if (s.opciones && s.opciones.length) return 'desde ' + clp(Math.min(...s.opciones.map((o) => o.precio)));
  return (s.desde ? 'desde ' : '') + clp(s.precio);
}

/** Valor del servicio elegido en la agenda (opción, pack y complemento). */
export function valorAgenda(st, s, cfg) {
  if (!s) return 0;
  let v = s.precio || 0;
  if (s.opciones && s.opciones.length) {
    const o = s.opciones.find((x) => x.nombre === st.opt);
    if (!o) return 0;
    v = st.plan === 'sesion' ? o.precio : o[st.plan];
  }
  if (st.add && cfg.complementos) v += cfg.complementos.precio;
  return v || 0;
}

export function detalleAgenda(st, s) {
  if (!s) return '';
  return [s.nombre, st.opt, st.plan !== 'sesion' ? PLANES[st.plan] : '', st.add ? '+ ' + st.add : ''].filter(Boolean).join(' · ');
}

/** Descuento de bienvenida (solo sesión individual), total y abono. */
export function calculoAgenda(st, s, cfg, cod) {
  const v = valorAgenda(st, s, cfg);
  const c = String(cod || '').trim().toUpperCase();
  const okCod = !!c && c === 'BIENVENIDA' + cfg.descuento && st.plan === 'sesion';
  const desc = okCod ? Math.round((v * cfg.descuento) / 100) : 0;
  const total = v - desc;
  return { v, desc, total, abono: Math.round((total * cfg.abonoPct) / 100), okCod, cod: c };
}
