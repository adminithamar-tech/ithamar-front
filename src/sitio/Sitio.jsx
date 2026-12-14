import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '../styles/sitio.css';
import { api, ev } from '../lib/api.js';
import { waUrl } from '../lib/formato.js';
import { SitioCtx, CFG_INICIAL, CAT_INICIAL, AGENDA_INICIAL, FORM_INICIAL } from './contexto.js';
import { FondoVivo, useReveal } from './efectos.jsx';
import { Header, Hero, Ritual, Puertas, Buscador, Carta, Lydda, Regalar, Testimonios, Ubicacion, Politicas, Faq, Privacidad, Cta, Footer, Flotantes } from './Secciones.jsx';
import Agenda from './Agenda.jsx';
import Asistente from './Asistente.jsx';
import { ModalPromo, ModalPrivacidad } from './Modales.jsx';

const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* modo privado */ } };
const irA = (sel) => document.querySelector(sel)?.scrollIntoView({ behavior: 'smooth' });

export default function Sitio() {
  const [cfg, setCfg] = useState(CFG_INICIAL);
  const [cat, setCat] = useState(CAT_INICIAL);
  const [servicios, setServicios] = useState([]);
  const [estado, setEstado] = useState('cargando'); // cargando | listo | error
  const [modales, setModales] = useState([]);       // pila de modales abiertos
  const [vista, setVista] = useState({ tipo: 'cat', cat: null });
  const [q, setQ] = useState('');
  const [st, setSt] = useState(AGENDA_INICIAL);
  const [form, setForm] = useState(() => ({ ...FORM_INICIAL, cod: leer('ith_code') || '' }));
  const [asisVer, setAsisVer] = useState(0);
  const leadId = useRef(leer('ith_lead'));

  /* Datos del sitio: configuración, servicios y textos del catálogo (todo editable desde el panel). */
  useEffect(() => {
    let vivo = true;
    api('/api/site').then((d) => {
      if (!vivo) return;
      setCfg((c) => ({ ...c, ...d.config, complementos: d.complementos || null }));
      setCat({ categorias: d.categorias || [], necesidades: d.necesidades || [], complementos: d.complementos || null, politicas: d.politicas || [], negocio: { ...CAT_INICIAL.negocio, ...(d.negocio || {}) } });
      setServicios(d.servicios || []);
      setVista((v) => (v.cat ? v : { tipo: 'cat', cat: (d.categorias || [])[0]?.id || null }));
      setEstado('listo');
      if (d.config?.promoActiva !== false && leer('ith_promo2') !== '1') setTimeout(() => abrir('mPromo'), 1200);
    }).catch(() => vivo && setEstado('error'));
    return () => { vivo = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* Visita anónima (una por sesión del navegador). */
  useEffect(() => {
    try {
      if (!sessionStorage.getItem('ith_v')) { sessionStorage.setItem('ith_v', '1'); ev('visita', document.referrer ? new URL(document.referrer).hostname : 'directo'); }
    } catch { ev('visita', 'directo'); }
    const clic = (e) => {
      const a = e.target.closest('a'); if (!a) return;
      const u = a.getAttribute('href') || '';
      if (a.id === 'empBtn') ev('empresas_click');
      else if (u.includes('wa.me/')) ev('whatsapp_click', a.classList.contains('wa-float') ? 'botón flotante' : 'enlace');
      else if (u.includes('instagram.com')) ev('instagram_click');
      else if (u === '#regalar' && a.classList.contains('door')) ev('puerta_regalo');
    };
    document.addEventListener('click', clic, true);
    return () => document.removeEventListener('click', clic, true);
  }, []);

  /* Modales */
  const abrir = useCallback((id) => {
    setModales((m) => (m.includes(id) ? m : [...m, id]));
    if (id === 'mPromo') ev('promo_abierta');
    if (id === 'mPriv') ev('privacidad_abierta');
  }, []);
  const cerrar = useCallback((id) => {
    setModales((m) => m.filter((x) => x !== id));
    if (id === 'mPromo') guardar('ith_promo2', '1');
  }, []);
  useEffect(() => {
    document.body.style.overflow = modales.length ? 'hidden' : '';
    const esc = (e) => { if (e.key === 'Escape' && modales.length) cerrar(modales[modales.length - 1]); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [modales, cerrar]);

  const abrirWA = useCallback((texto, ventana) => {
    const url = waUrl(cfg.whatsapp, texto);
    if (ventana && !ventana.closed) ventana.location.href = url;
    else { const w = window.open(url, '_blank'); if (!w) location.href = url; }
  }, [cfg.whatsapp]);

  /* Agenda: acciones que usan la carta, las puertas y el asistente */
  const svcBy = useCallback((id) => servicios.find((s) => s.id === id), [servicios]);
  const pickSvc = useCallback((id, op) => {
    const s = servicios.find((x) => x.id === id); if (!s) return;
    ev('servicio_elegido', s.nombre);
    setSt((p) => ({ ...p, svc: id, opt: op || null, plan: 'sesion', add: '', step: p.mode ? (s.opciones?.length && !op ? 2 : 3) : 1 }));
    irA('#agenda');
  }, [servicios]);
  const preselect = useCallback((m) => {
    ev(m === 'box' ? 'puerta_box' : 'puerta_domicilio');
    setSt((p) => ({ ...p, mode: m, step: 2 }));
    irA('#agenda');
  }, []);

  /* Recuperación de reservas sin terminar (solo con autorización expresa) */
  const guardarLead = useCallback(async (d) => {
    try {
      const r = await api('/api/leads', { method: 'POST', body: { id: leadId.current, ...d } });
      if (r.id) { leadId.current = r.id; guardar('ith_lead', r.id); }
    } catch { /* no bloquea la navegación */ }
  }, []);
  const olvidarLead = useCallback(() => { leadId.current = null; guardar('ith_lead', null); }, []);

  const abrirAsistente = useCallback(() => { setAsisVer((n) => n + 1); ev('asistente_inicio'); abrir('mAsis'); }, [abrir]);
  const guardarCodigo = useCallback((c) => { guardar('ith_promo2', '1'); guardar('ith_code', c); setForm((f) => ({ ...f, cod: c })); }, []);

  useReveal(estado);

  const ctx = useMemo(() => ({
    cfg, cat, servicios, estado, vista, setVista, q, setQ, st, setSt, form, setForm, svcBy, pickSvc, preselect,
    abrir, cerrar, abrirWA, abrirAsistente, guardarLead, olvidarLead, leadId, guardarCodigo, irA,
  }), [cfg, cat, servicios, estado, vista, q, st, form, svcBy, pickSvc, preselect, abrir, cerrar, abrirWA, abrirAsistente, guardarLead, olvidarLead, guardarCodigo]);

  return (
    <SitioCtx.Provider value={ctx}>
      <FondoVivo />
      <Header />
      <Hero />
      <Ritual />
      <Puertas />
      <Buscador />
      <Carta />
      <div className="color-line thin" />
      <Lydda />
      <Regalar />
      <Testimonios />
      <Agenda />
      <Ubicacion />
      <div className="color-line" />
      <Politicas />
      <Faq />
      <Privacidad />
      <Cta />
      <Footer />
      <Flotantes />
      <Asistente abierto={modales.includes('mAsis')} version={asisVer} />
      <ModalPromo abierto={modales.includes('mPromo')} />
      <ModalPrivacidad abierto={modales.includes('mPriv')} />
    </SitioCtx.Provider>
  );
}
