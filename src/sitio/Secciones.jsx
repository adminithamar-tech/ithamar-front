import { useEffect, useMemo, useRef, useState } from 'react';
import { useSitio, precioTxt } from './contexto.js';
import { imgSrc, ev, apiUrl } from '../lib/api.js';
import { clp, norm, waUrl } from '../lib/formato.js';

/* ================= ENCABEZADO ================= */
export function Header() {
  const { cfg, abrir } = useSitio();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const f = () => setScrolled(scrollY > 40);
    addEventListener('scroll', f, { passive: true }); f();
    return () => removeEventListener('scroll', f);
  }, []);
  const links = [['#buscar', 'Para ti'], ['#servicios', 'Servicios'], ['#nosotros', 'Lydda'], ['#ubicacion', 'Casa Mora'], ['#regalar', 'Gift cards'], ['#faq', 'Preguntas']];
  return (
    <header id="top" className={scrolled ? 'scrolled' : ''}>
      {cfg.promoActiva && (
        <button className="topbar" onClick={() => abrir('mPromo')}>
          <span>✦ Regalo de bienvenida: <b>{cfg.descuento}% de descuento</b> en tu primera sesión</span><u>Suscríbete aquí</u>
        </button>
      )}
      <div className="color-line thin" />
      <div className="wrap bar">
        <a href="#" className="logo"><img src="/img/logo.png" alt="ITHAMAR" /></a>
        <nav>
          <button className="burger" aria-label="Menú" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>☰</button>
          <ul className={menu ? 'open' : ''}>
            {links.map(([h, t]) => <li key={h}><a href={h} onClick={() => setMenu(false)}>{t}</a></li>)}
          </ul>
        </nav>
        <a href="#agenda" className="btn btn-primary nav-cta">Agendar</a>
      </div>
    </header>
  );
}

/* ================= ENTRADA ================= */
export function Hero() {
  const { cfg, abrirAsistente } = useSitio();
  return (
    <section className="hero" id="inicio">
      <div className="hero-frame-lines" aria-hidden="true" />
      <div className="wrap hero-grid">
        <div className="hero-txt">
          <img className="hero-logo reveal" src="/img/logo.png" alt="ITHAMAR" width="1691" height="617" />
          <span className="eyebrow reveal">Autocuidado &nbsp;·&nbsp; Salud integral &nbsp;·&nbsp; Providencia</span>
          <h1 className="reveal">Un espacio dedicado<br />al <em>amor</em>, la <em>calma</em><br />y el <em>equilibrio</em>.</h1>
          <p className="lead reveal">Masajes, drenajes, terapias holísticas y yoga para armonizar cuerpo, mente y energía. Te recibimos en Casa Mora, Providencia, o llegamos hasta tu hogar.</p>
          <div className="hero-actions reveal">
            <a href="#agenda" className="btn btn-primary">Reservar mi sesión</a>
            <button className="btn btn-link" onClick={abrirAsistente}>Te ayudo a elegir <span aria-hidden="true">→</span></button>
          </div>
        </div>
        <figure className="hero-portrait reveal">
          <div className="halo" aria-hidden="true"><i /><i /><i /></div>
          <div className="hero-photo"><img src={imgSrc(cfg.imagenes?.hero || 'img/fotos/lydda-portada.webp')} alt="Lydda, fundadora de ITHAMAR" width="1200" height="1200" /></div>
          <figcaption><span className="sig">Lydda</span><small>Fundadora de ITHAMAR</small></figcaption>
        </figure>
      </div>
      <a href="#ritual" className="scroll-cue" aria-label="Seguir bajando"><span /></a>
    </section>
  );
}

/* ================= RITUAL (se dibuja al bajar y se deshace al subir) ================= */
const PASOS_RITUAL = [
  ['Te escuchamos', 'Nos cuentas cómo llegas, qué necesitas y si hay algo que debamos considerar.'],
  ['Preparamos tu espacio', 'En el box o en tu hogar: aromas, temperatura, música suave y total privacidad.'],
  ['Te entregas a la calma', 'La sesión se adapta a ti. Puedes pedir más o menos presión en cualquier momento.'],
  ['Te acompañamos después', 'Recomendaciones para prolongar el bienestar en tu día a día.'],
];
export function Ritual() {
  const secRef = useRef(null), svgRef = useRef(null), stepsRef = useRef(null), barRef = useRef(null), btRef = useRef(null);
  useEffect(() => {
    const sec = secRef.current, svg = svgRef.current; if (!sec || !svg) return undefined;
    const groups = [...svg.querySelectorAll('.r-l')].map((g) => {
      const els = g.tagName === 'g' ? [...g.children] : [g];
      return els.map((el) => { const L = el.getTotalLength ? el.getTotalLength() : 300; el.style.strokeDasharray = L; el.style.strokeDashoffset = L; return [el, L]; });
    });
    const steps = [...stepsRef.current.children], halo = svg.querySelector('.r-halo');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (v) => Math.max(0, Math.min(1, v));
    function paint(k) {
      groups.forEach((els, i) => { const p = clamp(k * 4 - i); els.forEach(([el, L]) => { el.style.strokeDashoffset = L * (1 - p); }); });
      const idx = Math.min(3, Math.floor(k * 4));
      steps.forEach((li, i) => li.classList.toggle('on', (i <= idx && k > 0.02) || i === 0));
      halo.style.transform = `scale(${0.85 + 0.15 * Math.sin(k * Math.PI * 6) ** 2})`;
      btRef.current.textContent = Math.sin(k * Math.PI * 6) >= 0 ? 'Inhala' : 'Exhala';
      barRef.current.style.width = k * 100 + '%';
    }
    function onScroll() {
      if (reduce || innerWidth <= 900) { paint(1); return; }
      const r = sec.getBoundingClientRect(), tot = sec.offsetHeight - innerHeight;
      paint(clamp(-r.top / tot));
    }
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); };
  }, []);
  return (
    <section className="ritual" id="ritual" aria-label="Tu experiencia en ITHAMAR" ref={secRef}>
      <div className="ritual-sticky">
        <div className="wrap ritual-grid">
          <div className="ritual-art" aria-hidden="true">
            <svg viewBox="0 0 400 400" ref={svgRef}>
              <defs><linearGradient id="gLine" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#9C84B5" /><stop offset=".55" stopColor="#C79BBE" /><stop offset="1" stopColor="#9AA88E" /></linearGradient></defs>
              <circle className="r-halo" cx="200" cy="200" r="150" />
              <path className="r-l r1" d="M262 72 A150 150 0 1 0 300 318" />
              <g className="r-l r2"><path d="M200 300 C172 262 172 222 200 192 C228 222 228 262 200 300Z" /><path d="M200 300 C160 286 140 256 146 222 C176 228 196 258 200 300Z" /><path d="M200 300 C240 286 260 256 254 222 C224 228 204 258 200 300Z" /></g>
              <g className="r-l r3"><path d="M200 300 C150 304 116 284 104 254 C138 248 178 266 200 300Z" /><path d="M200 300 C250 304 284 284 296 254 C262 248 222 266 200 300Z" /><path d="M118 312 Q200 330 282 312" /></g>
              <g className="r-l r4"><path d="M200 168 v-34" /><path d="M226 174 l18 -28" /><path d="M174 174 l-18 -28" /><path d="M246 192 l28 -18" /><path d="M154 192 l-28 -18" /><circle cx="200" cy="120" r="4" /><circle cx="300" cy="318" r="7" /><path d="M300 304 v-8 M300 332 v8 M286 318 h-8 M314 318 h8" /></g>
            </svg>
            <div className="breath"><span ref={btRef}>Inhala</span></div>
          </div>
          <div className="ritual-txt">
            <span className="eyebrow">Así cuidamos de ti</span>
            <h2 className="title">Tu ritual, <em>paso a paso</em></h2>
            <ol className="steps-r" ref={stepsRef}>
              {PASOS_RITUAL.map(([t, p], i) => <li key={t}><b>0{i + 1}</b><div><h3>{t}</h3><p>{p}</p></div></li>)}
            </ol>
          </div>
        </div>
        <div className="ritual-bar" aria-hidden="true"><i ref={barRef} /></div>
      </div>
    </section>
  );
}

/* ================= PUERTAS ================= */
export function Puertas() {
  const { cfg, preselect } = useSitio();
  const im = cfg.imagenes || {};
  return (
    <section className="doors" id="puertas">
      <div className="wrap">
        <div className="center reveal">
          <span className="eyebrow">Tres formas de vivir ITHAMAR</span>
          <h2 className="title">¿Cómo quieres <em>tu pausa</em>?</h2>
        </div>
        <div className="door-row">
          <button className="door reveal" onClick={() => preselect('box')} aria-label="Agendar en Casa Mora, Providencia">
            <span className="d-photo"><img src={imgSrc(im.box || 'img/fotos/aromaterapia.webp')} alt="" loading="lazy" /></span>
            <span className="d-num">I</span>
            <svg className="d-art" viewBox="0 0 120 160" aria-hidden="true"><path d="M20 150 V60 A40 40 0 0 1 100 60 V150" /><path d="M34 150 V64 A26 26 0 0 1 86 64 V150" /><path d="M40 118 h40 M44 118 v14 M76 118 v14" /><path d="M60 40 v8" /><circle cx="60" cy="52" r="4" /><path d="M10 150 h100" /></svg>
            <span className="d-name">Casa Mora</span>
            <span className="d-sub">{cfg.direccion}, {cfg.comuna}. Lunes a sábado.</span>
            <span className="d-cta">Reservar en Casa Mora →</span>
          </button>
          <button className="door reveal" onClick={() => preselect('domicilio')} aria-label="Agendar a domicilio">
            <span className="d-photo"><img src={imgSrc(im.domicilio || 'img/fotos/domicilio.webp')} alt="" loading="lazy" /></span>
            <span className="d-num">II</span>
            <svg className="d-art" viewBox="0 0 120 160" aria-hidden="true"><path d="M18 78 L60 42 L102 78" /><path d="M28 70 V138 H92 V70" /><rect x="48" y="100" width="24" height="38" /><rect x="36" y="82" width="16" height="14" /><rect x="68" y="82" width="16" height="14" /><path d="M60 138 C60 146 50 148 46 156 M60 138 C60 146 70 148 74 156" /><path d="M84 52 v-14 h8 v22" /></svg>
            <span className="d-name">A domicilio</span>
            <span className="d-sub">Llevamos camilla, aceites y calma. Traslado desde <span className="nw">{clp(cfg.recargoDomicilio)}</span> según sector.</span>
            <span className="d-cta">Reservar a domicilio →</span>
          </button>
          <a className="door reveal" href="#regalar" aria-label="Regalar una gift card o cotizar para empresas">
            <span className="d-photo"><img src="/img/fotos/antifaz-semilla.webp" alt="" loading="lazy" /></span>
            <span className="d-num">III</span>
            <svg className="d-art" viewBox="0 0 120 160" aria-hidden="true"><rect x="20" y="62" width="80" height="86" rx="3" /><path d="M14 62 h92 v18 h-92z" /><path d="M60 62 V148" /><path d="M60 62 C44 40 26 50 36 62 M60 62 C76 40 94 50 84 62" /><circle cx="60" cy="110" r="10" /><path d="M60 100 v20 M50 110 h20" /></svg>
            <span className="d-name">Regalar calma</span>
            <span className="d-sub">Gift cards, productos de bienestar y programas para empresas.</span>
            <span className="d-cta">Ver regalos →</span>
          </a>
        </div>
      </div>
    </section>
  );
}

/* ================= GUÍA: ¿QUÉ ESTÁS BUSCANDO HOY? ================= */
export function Buscador() {
  const { cat, setVista, vista, q, setQ, abrirAsistente, irA } = useSitio();
  const t = useRef(null);
  const elegir = (n) => {
    ev('servicio_elegido', 'necesidad: ' + n.titulo);
    if (n.ir) { irA(n.ir); return; }
    setQ(''); setVista({ tipo: 'need', need: n.id }); irA('#servicios');
  };
  const buscar = (valor) => {
    setQ(valor);
    clearTimeout(t.current);
    t.current = setTimeout(() => {
      const s = valor.trim();
      setVista(s ? { tipo: 'q', q: s } : { tipo: 'cat', cat: vista.cat || cat.categorias[0]?.id });
    }, 180);
  };
  return (
    <section className="finder" id="buscar">
      <div className="wrap">
        <div className="center reveal">
          <span className="eyebrow">Te ayudamos a elegir</span>
          <h2 className="title">¿Qué estás <em>buscando hoy</em>?</h2>
          <p className="lead">No necesitas saber el nombre de cada terapia. Cuéntanos cómo te sientes y te mostramos lo indicado.</p>
        </div>
        <div className="need-grid">
          {cat.necesidades.map((n) => (
            <button key={n.id} className="need reveal in" onClick={() => elegir(n)}><b>{n.titulo}</b><span>{n.texto}</span><i aria-hidden="true">→</i></button>
          ))}
        </div>
        <div className="asis-launch reveal"><div><b>¿No sabes qué elegir?</b><span>Responde 4 preguntas y te recomiendo la sesión ideal para ti.</span></div><button className="btn" onClick={abrirAsistente}>Te ayudo a elegir</button></div>
        <div className="search reveal">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          <input type="search" value={q} onChange={(e) => buscar(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); irA('#servicios'); } }}
            placeholder="O busca por síntoma o terapia: espalda, estrés, piernas, embarazo, reiki…" aria-label="Buscar en el catálogo" autoComplete="off" maxLength={80} />
        </div>
      </div>
    </section>
  );
}

/* ================= CARTA DE SERVICIOS ================= */
const SINONIMOS = { espalda: 'descontracturante relajacion restaurativo', cuello: 'descontracturante maxilofacial craneal champi', contractura: 'descontracturante deportivo', dolor: 'descontracturante deportivo reiki auriculoterapia biomagnetismo', estres: 'relajacion champi reiki floral restaurativo yogaterapia', ansiedad: 'floral reiki yogaterapia relajacion', insomnio: 'relajacion reiki floral champi', cabeza: 'craneal champi maxilofacial', mandibula: 'maxilofacial bruxismo', bruxismo: 'maxilofacial bruxismo', piernas: 'drenaje deportivo reflexologia', hinchazon: 'drenaje', retencion: 'drenaje', liquido: 'drenaje', postoperatorio: 'drenaje', cirugia: 'drenaje', celulitis: 'reductivo', reducir: 'reductivo', reafirmar: 'reductivo', gluteo: 'reductivo deportivo', embarazo: 'embarazada', embarazada: 'embarazada', deporte: 'deportivo', entrenar: 'deportivo', sauna: 'sauna', regalo: 'guatero aromaterapia', yoga: 'yoga', energia: 'reiki biomagnetismo', emociones: 'floral reiki' };

function buscarServicios(q, servicios, categorias) {
  const words = norm(q).split(/\s+/).filter(Boolean); const terms = [];
  words.forEach((w) => { terms.push(w); Object.entries(SINONIMOS).forEach(([k, v]) => { if (k.startsWith(w) || w.startsWith(k)) terms.push(...v.split(' ')); }); });
  return servicios.map((s) => {
    const cn = (categorias.find((c) => c.id === s.categoria) || {}).nombre;
    const hay = norm([s.nombre, s.descripcion, s.incluye, s.zonas, s.idealPara, cn].join(' '));
    let sc = 0; terms.forEach((t) => { if (norm(s.nombre).includes(t)) sc += 3; else if (hay.includes(t)) sc += 1; });
    return [s, sc];
  }).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
}

function ItemCarta({ s }) {
  const { pickSvc, abrirWA } = useSitio();
  const prod = s.tipo === 'producto';
  const meta = [s.duracion, s.incluye ? 'Incluye ' + s.incluye.toLowerCase() : ''].filter(Boolean).join(' · ');
  const packs = s.opciones?.some((o) => o.pack3);
  const elegirOp = (o) => {
    if (prod) { ev('servicio_elegido', s.nombre); abrirWA(`Hola ITHAMAR 🌷 Quiero comprar:\n\n• ${s.nombre} · ${o.nombre}\n\n¿Cómo coordino el pago y la entrega?`); }
    else pickSvc(s.id, o.nombre);
  };
  return (
    <article className={'item' + (s.destacado ? ' star' : '')}>
      <div className="it-img"><img src={imgSrc(s.imagen)} alt="" loading="lazy" />{s.destacado && <span className="flag">{s.destacado}</span>}</div>
      <div className="it-bd">
        <div className="it-head"><h3>{s.nombre}</h3><span className="it-price">{precioTxt(s)}</span></div>
        {meta && <div className="it-meta">{meta}</div>}
        <p>{s.descripcion}</p>
        {s.idealPara && <p className="small"><b>Ideal para:</b> {s.idealPara}</p>}
        {s.zonas && <p className="small"><b>Zonas:</b> {s.zonas}</p>}
        {s.opciones?.length > 0 && (packs ? (
          <div className="tbl-wrap"><table className="ptbl">
            <thead><tr><th>Opción</th><th>Sesión</th><th>Pack 3</th><th>Pack 6</th></tr></thead>
            <tbody>{s.opciones.map((o) => {
              const a3 = o.precio * 3 - o.pack3, a6 = o.precio * 6 - o.pack6;
              return (
                <tr key={o.nombre}>
                  <td><b>{o.nombre}</b>{o.duracion && <small>{o.duracion}</small>}</td>
                  <td>{clp(o.precio)}</td>
                  <td>{clp(o.pack3)}{a3 > 0 && <small className="save">ahorras {clp(a3)}</small>}</td>
                  <td>{clp(o.pack6)}{a6 > 0 && <small className="save">ahorras {clp(a6)}</small>}</td>
                </tr>
              );
            })}</tbody>
          </table></div>
        ) : (
          <div className="var">{s.opciones.map((o) => (
            <button key={o.nombre} className="var-b" onClick={() => elegirOp(o)}><span>{o.nombre}{o.duracion ? ' · ' + o.duracion : ''}</span><b>{clp(o.precio)}</b></button>
          ))}</div>
        ))}
        {s.nota && <p className="small muted">{s.nota}</p>}
        <div className="it-act">
          {prod ? <span className="small muted">Elige tu opción para pedirla por WhatsApp</span> : <button className="btn btn-primary sm go" onClick={() => pickSvc(s.id)}>Reservar</button>}
          {s.soloCasaMora && <span className="pill">Solo en Casa Mora</span>}
        </div>
      </div>
    </article>
  );
}

export function Carta() {
  const { cfg, cat, servicios, estado, vista, setVista, setQ } = useSitio();
  const catActual = vista.cat || cat.categorias[0]?.id;
  const tabs = cat.categorias.filter((c) => servicios.some((s) => s.categoria === c.id));
  const resultado = useMemo(() => {
    if (vista.tipo === 'need') return servicios.filter((s) => (s.necesidades || []).includes(vista.need));
    if (vista.tipo === 'q') return buscarServicios(vista.q, servicios, cat.categorias);
    return servicios.filter((s) => s.categoria === catActual);
  }, [vista, servicios, cat.categorias, catActual]);
  const verCat = (id) => { setQ(''); setVista({ tipo: 'cat', cat: id }); };
  const c = cat.categorias.find((x) => x.id === catActual);
  const k = cfg.complementos;
  let etiqueta = '';
  if (vista.tipo === 'need') etiqueta = 'Recomendado para: ' + (cat.necesidades.find((n) => n.id === vista.need)?.titulo || '').toLowerCase();
  if (vista.tipo === 'q') etiqueta = `Resultados para “${vista.q}”`;
  return (
    <section id="servicios" className="carta">
      <div className="wrap">
        <div className="center reveal">
          <span className="eyebrow">Carta de bienestar</span>
          <h2 className="title">Nuestros <em>servicios</em></h2>
        </div>
        <div className="cat-tabs" role="tablist">
          {tabs.map((t) => {
            const on = vista.tipo === 'cat' && catActual === t.id;
            return <button key={t.id} role="tab" className={'ctab' + (on ? ' on' : '')} aria-selected={on} onClick={() => verCat(t.id)}>{t.nombre}</button>;
          })}
        </div>
        {vista.tipo !== 'cat' && (
          <div className="reco"><span>{etiqueta} · {resultado.length} {resultado.length === 1 ? 'opción' : 'opciones'}</span><button className="btn btn-link" onClick={() => verCat(cat.categorias[0]?.id)}>Ver toda la carta ×</button></div>
        )}
        <div>
          {estado === 'cargando' && <div className="empty-s">Cargando la carta de servicios…</div>}
          {estado === 'error' && <div className="empty-s">No pudimos cargar la carta en este momento. <a href={waUrl(cfg.whatsapp, 'Hola ITHAMAR 🌷 Quiero conocer sus servicios.')} target="_blank" rel="noopener">Escríbenos por WhatsApp</a> y te ayudamos.</div>}
          {estado === 'listo' && vista.tipo === 'cat' && c && <div className="cat-intro"><p>{c.intro}</p></div>}
          {estado === 'listo' && resultado.map((s) => <ItemCarta key={s.id} s={s} />)}
          {estado === 'listo' && vista.tipo !== 'cat' && !resultado.length && (
            <div className="empty-s">No encontramos coincidencias. Prueba con otra palabra o <a href={waUrl(cfg.whatsapp, 'Hola ITHAMAR 🌷 Necesito ayuda para elegir una terapia.')} target="_blank" rel="noopener">pregúntanos por WhatsApp</a>.</div>
          )}
          {estado === 'listo' && vista.tipo === 'cat' && catActual === 'masajes' && k && (
            <div className="addons"><div><span className="eyebrow">Complementa tu sesión</span><h3>Agrega a tu masaje por {clp(k.precio)}</h3><p>Considera {k.minutos} minutos adicionales.</p></div><ul>{k.items.map((i) => <li key={i}>{i}</li>)}</ul></div>
          )}
        </div>
        <p className="note">Toda atención es personalizada: la duración puede variar según la técnica, tu umbral de dolor y tus necesidades. Valores en pesos chilenos.</p>
      </div>
    </section>
  );
}

/* ================= LYDDA ================= */
const DISCIPLINAS = ['Mindfulness', 'Reiki', 'Terapia floral para infancias y adolescencias', 'Reflexología', 'Auriculoterapia', 'Biomagnetismo', 'Masoterapia integral', 'Cuidados de enfermería con enfoque mindfulness', 'Yoga de la risa', 'Yoga infantil', 'Yoga terapéutico para personas mayores', 'Hatha Yoga', 'Aero Yoga'];
const GALERIA = [['t', 'masaje-para-2.webp', 'Sala de Casa Mora preparada para dos personas'], ['w', 'l45-2.webp', 'Masaje de espalda'], ['', 'lu12-2.webp', 'Esencias florales'], ['', 'img_6437.webp', 'Sala de Aero Yoga'], ['', 'reiki-mayores.webp', 'Sonoterapia y Reiki'], ['w', 'embarazadas.webp', 'Sala de atención']];
export function Lydda() {
  const { cfg } = useSitio();
  return (
    <section className="about" id="nosotros">
      <div className="wrap about-grid">
        <div className="collage reveal">
          <img src={imgSrc(cfg.imagenes?.nosotros || 'img/fotos/9d569315.webp')} alt="Lydda Ithamar Urrutia Fuentealba" />
          <img src="/img/fotos/img_7659.webp" alt="Sonoterapia con cuenco" />
          <img src="/img/fotos/c7ca58ea.webp" alt="Lydda en un evento de bienestar" />
        </div>
        <div className="reveal">
          <span className="eyebrow">Fundadora de Ithamar.cl</span>
          <h2 className="title">Hola, soy <em>Lydda</em></h2>
          <p className="cred">TENS · Especialista en terapias complementarias y holísticas · Masoterapeuta integral · Profesora de Yoga integral</p>
          <p className="lead">Mi camino profesional está ligado al bienestar, la salud, el movimiento y el acompañamiento de las personas en sus distintos procesos. Me caracteriza una atención cercana, amorosa, respetuosa y comprometida: miro a cada persona de manera integral, considerando su cuerpo, sus emociones, su historia y sus necesidades.</p>
          <p className="lead" style={{ marginTop: '1rem' }}>Ithamar.cl nació desde el amor por el bienestar y el deseo de compartir herramientas para reconectar con nosotros mismos, cuidar nuestra salud y encontrar equilibrio en medio de la vida cotidiana.</p>
          <ul className="creds">
            <li><b>Docente en IP Chile</b><span>Formación de Técnicos en Salud Natural y Terapias Complementarias</span></li>
            <li><b>Profesora de Yoga Wellness en AIEP</b><span>Yoga integral y bienestar</span></li>
            <li><b>Estudiante de Medicina China</b><span>Escuela San Bao, en práctica clínica</span></li>
          </ul>
          <details className="disc"><summary>Terapias y disciplinas que realizo</summary>
            <div className="chips">{DISCIPLINAS.map((d) => <span key={d}>{d}</span>)}</div>
          </details>
          <p className="sign">“Será un honor acompañarte en tu camino hacia el bienestar.”</p>
          <a href="#agenda" className="btn btn-primary" style={{ marginTop: 22 }}>Agenda tu hora</a>
        </div>
      </div>
      <div className="wrap">
        <div className="gallery reveal">
          {GALERIA.map(([cl, f, alt]) => <img key={f} className={cl || undefined} src={'/img/fotos/' + f} alt={alt} loading="lazy" />)}
        </div>
      </div>
    </section>
  );
}

/* ================= GIFT CARDS + EMPRESAS ================= */
function GiftCard3D({ svc, para, de, msg }) {
  const stg = useRef(null), card = useRef(null);
  const [activo, setActivo] = useState(false);
  const reduce = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  useEffect(() => {
    if (reduce || !svc || !card.current) return;
    const c = card.current; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
  }, [svc, reduce]);
  const mover = (e) => {
    if (reduce) return;
    const r = card.current.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height, s = stg.current.style;
    setActivo(true);
    s.setProperty('--ry', ((px - 0.5) * 22).toFixed(2) + 'deg'); s.setProperty('--rx', ((0.5 - py) * 16).toFixed(2) + 'deg');
    s.setProperty('--mx', (px * 100).toFixed(1) + '%'); s.setProperty('--my', (py * 100).toFixed(1) + '%');
  };
  const salir = () => { setActivo(false); ['--rx', '--ry'].forEach((k) => stg.current.style.setProperty(k, '0deg')); };
  return (
    <div className={'gc-stage' + (activo ? ' on' : '')} ref={stg} onPointerMove={mover} onPointerLeave={salir}>
      <div className="gc3d" ref={card} aria-label="Vista previa de tu gift card">
        <div className="gc-face">
          <i className="gc-holo" /><i className="gc-shine" /><i className="gc-spark" />
          <div className="gc-row"><img src="/img/logo.png" alt="ITHAMAR" className="gc-logo" /><span className="gc-tag">Gift Card</span></div>
          <div className="gc-svc">{svc || 'Un momento de calma'}</div>
          <div className="gc-msg">{msg ? `“${msg}”` : '“Para que te regales una pausa”'}</div>
          <div className="gc-row gc-foot"><span><small>Para</small><b>{para || 'Alguien especial'}</b></span><span><small>De</small><b>{de || 'Con cariño'}</b></span><span className="gc-chip" aria-hidden="true" /></div>
        </div>
      </div>
    </div>
  );
}

export function Regalar() {
  const { cfg, servicios, abrirWA } = useSitio();
  const [g, setG] = useState({ servicio: '', para: '', de: '', dedicatoria: '' });
  const selRef = useRef(null);
  const set = (k) => (e) => setG((x) => ({ ...x, [k]: e.target.value }));
  const pedir = () => {
    const s = g.servicio, para = g.para.trim(), de = g.de.trim(), m = g.dedicatoria.trim();
    if (!s) { selRef.current?.focus(); return; }
    fetch(apiUrl('/api/giftcards'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ servicio: s, para, de, dedicatoria: m }) }).catch(() => {});
    let msg = `Hola ITHAMAR 🌷 Quiero una Gift Card:\n\n• Servicio: ${s}`;
    if (para) msg += `\n• Para: ${para}`; if (de) msg += `\n• De parte de: ${de}`; if (m) msg += `\n• Dedicatoria: ${m}`;
    abrirWA(msg);
  };
  return (
    <section className="gift" id="regalar">
      <div className="wrap">
        <div className="center reveal">
          <span className="eyebrow">Regala bienestar</span>
          <h2 className="title">Gift cards y <em>bienestar para empresas</em></h2>
          <p className="lead">Regala una experiencia ITHAMAR: el obsequio perfecto para quien desea desconectarse, revitalizarse o disfrutar de un momento de calma.</p>
        </div>
        <div className="gift-grid">
          <div className="gift-card reveal">
            <GiftCard3D svc={g.servicio} para={g.para.trim()} de={g.de.trim()} msg={g.dedicatoria.trim()} />
            <h3>Gift Card ITHAMAR</h3>
            <p>Elige cualquiera de nuestros servicios y sorprende a alguien especial con un regalo que nutre cuerpo, mente y espíritu.</p>
            <div className="gc-form">
              <select ref={selRef} value={g.servicio} onChange={set('servicio')} aria-label="Servicio a regalar">
                <option value="">Elige el servicio a regalar</option>
                {servicios.filter((s) => s.tipo !== 'producto').map((s) => <option key={s.id}>{s.nombre}</option>)}
              </select>
              <input value={g.para} onChange={set('para')} placeholder="¿Para quién es?" maxLength={80} />
              <input value={g.de} onChange={set('de')} placeholder="¿De parte de quién?" maxLength={80} />
              <textarea value={g.dedicatoria} onChange={set('dedicatoria')} rows="2" placeholder="Dedicatoria (opcional)" maxLength={300} />
              <button className="btn btn-primary" onClick={pedir}>Pedir gift card por WhatsApp</button>
            </div>
            <small className="gc-note">Vigencia de 2 meses desde la compra. Reactivable dentro de los 2 meses siguientes al vencimiento por <span className="nw">$15.000</span>. Transferible previa coordinación; no canjeable por dinero.</small>
          </div>
          <div className="gift-card alt reveal">
            <img className="emp-img" src="/img/fotos/evento-corporativo.webp" alt="Espacio de masajes en evento corporativo" loading="lazy" />
            <span className="eyebrow">Programas corporativos</span>
            <h3>Bienestar para tu equipo</h3>
            <p>Pausas saludables, masajes en la oficina, yoga y mindfulness, talleres de autocuidado y gift cards corporativas.</p>
            <ul><li>Masajes express en tu empresa o evento</li><li>Yoga, mindfulness y talleres</li><li>Gift cards para tu equipo</li></ul>
            <a className="btn btn-ghost" id="empBtn" target="_blank" rel="noopener" href={waUrl(cfg.whatsapp, 'Hola ITHAMAR, quiero cotizar un programa de bienestar para mi empresa.')}>Cotizar para mi empresa</a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================= TESTIMONIOS (solo si se cargan desde el panel) ================= */
export function Testimonios() {
  const { cfg } = useSitio();
  const t = (cfg.testimonios || []).filter((x) => x.texto);
  if (!t.length) return null;
  return (
    <section className="testi" id="testimonios">
      <div className="wrap">
        <div className="center reveal in">
          <span className="eyebrow">Lo que dicen quienes nos visitan</span>
          <h2 className="title">Experiencias <em>reales</em></h2>
        </div>
        <div className="testi-grid">
          {t.map((x, i) => <div className="t-card" key={i}><div className="stars">★★★★★</div><p>“{x.texto}”</p><b>{x.nombre}</b>{x.servicio && <small>{x.servicio}</small>}</div>)}
        </div>
      </div>
    </section>
  );
}

/* ================= UBICACIÓN Y HORARIOS ================= */
export function Ubicacion() {
  const { cfg, cat } = useSitio();
  return (
    <section className="lugar" id="ubicacion">
      <div className="wrap lugar-grid">
        <img className="lugar-img reveal" src="/img/fotos/embarazada1.webp" alt="Sala de atención en Casa Mora" loading="lazy" />
        <div className="reveal">
          <span className="eyebrow">Dónde atendemos</span>
          <h2 className="title">Casa <em>Mora</em></h2>
          <p className="addr"><b>{cfg.direccion}</b>, {cfg.comuna}, Santiago</p>
          <table className="hor" aria-label="Horario de atención"><tbody>
            {cat.negocio.horarioTexto.map(([d, h]) => <tr key={d}><th>{d}</th><td>{h}</td></tr>)}
          </tbody></table>
          <div className="dom-note"><b>Atención a domicilio</b>Valor del servicio más traslado desde <span className="nw">{clp(cfg.recargoDomicilio)}</span>, según el sector. Te lo confirmamos al agendar.</div>
          <div className="lugar-btns"><a className="btn btn-primary" href="#agenda">Reservar hora</a><a className="btn btn-link" href={cat.negocio.mapa} target="_blank" rel="noopener">Cómo llegar ↗</a></div>
        </div>
      </div>
    </section>
  );
}

/* ================= POLÍTICAS ================= */
export function Politicas() {
  const { cat } = useSitio();
  return (
    <section id="politicas">
      <div className="wrap">
        <div className="center reveal">
          <span className="eyebrow">Ithamar.cl · Bienestar integral, terapia y autocuidado</span>
          <h2 className="title">Políticas de atención <em>y reserva</em></h2>
          <p className="lead">Nos permiten cuidar tu experiencia, nuestro tiempo y las condiciones para atenderte con calidad.</p>
        </div>
        <div className="faq pol-list">
          {cat.politicas.map(([t, x], i) => <details key={t} open={i < 2}><summary><span className="pn">{i + 1}</span>{t}</summary><p>{x}</p></details>)}
        </div>
      </div>
    </section>
  );
}

/* ================= PREGUNTAS FRECUENTES ================= */
export function Faq() {
  const { cfg } = useSitio();
  const faq = [
    ['¿Cómo confirmo mi hora?', `Al enviar tu solicitud se abre WhatsApp con todos los datos. Te respondemos con la confirmación y los datos para transferir el abono del ${cfg.abonoPct}%. Tu hora queda reservada al recibir el abono.`],
    ['¿Cuánto cuesta la atención a domicilio?', `El valor del servicio más un traslado desde ${clp(cfg.recargoDomicilio).replace(' ', '')}, según el sector. Necesitamos un estacionamiento disponible y un espacio con condiciones de higiene, privacidad y seguridad.`],
    [`¿Cómo uso el ${cfg.descuento}% de bienvenida?`, 'Suscríbete en la ventana de bienvenida y recibirás tu código. Escríbelo al agendar tu primera sesión. No es acumulable con packs, promociones ni Gift Cards.'],
    ['¿Qué debo informar antes de mi sesión?', 'Cualquier condición de salud, lesión, embarazo, alergia, medicamento o tratamiento. Así adaptamos la sesión y resguardamos tu bienestar.'],
    ['¿Las terapias reemplazan un tratamiento médico?', 'No. Son terapias complementarias que acompañan tu proceso de bienestar. No reemplazan la evaluación, diagnóstico ni tratamiento médico cuando corresponda.'],
  ];
  return (
    <section id="faq" className="faq-sec">
      <div className="wrap">
        <div className="center reveal">
          <span className="eyebrow">Preguntas frecuentes</span>
          <h2 className="title">Resolvemos tus <em>dudas</em></h2>
        </div>
        <div className="faq reveal">{faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      </div>
    </section>
  );
}

/* ================= FRANJA DE PRIVACIDAD, CTA Y PIE ================= */
export function Privacidad() {
  const { abrir } = useSitio();
  return (
    <div className="privacy-strip">
      <div className="wrap">
        <div>
          <span className="eyebrow">Tu privacidad también es bienestar</span>
          <h3>Cuidamos tus datos con el mismo respeto con que te cuidamos a ti</h3>
          <p>Tratamos tu información conforme a la Ley N° 19.628 y la Ley N° 21.719 de Protección de Datos Personales. Solo la usamos para agendar y adaptar tu sesión, y nunca la vendemos.</p>
        </div>
        <button className="btn btn-ghost" onClick={() => abrir('mPriv')}>Leer política de privacidad</button>
      </div>
    </div>
  );
}

export function Cta() {
  return (
    <section className="cta">
      <div className="wrap">
        <h2>Regálate un momento de pausa</h2>
        <p>En Casa Mora o en tu hogar. Te acompañamos con amor, calma y equilibrio.</p>
        <a href="#agenda" className="btn">Reservar ahora</a>
      </div>
    </section>
  );
}

export function Footer() {
  const { cfg, abrir } = useSitio();
  return (
    <footer>
      <div className="wrap">
        <div className="f-grid">
          <div>
            <img className="f-logo" src="/img/logo.png" alt="ITHAMAR" />
            <p className="f-text">Bienestar integral, terapia y autocuidado. Casa Mora, Providencia, y atención a domicilio.</p>
          </div>
          <div>
            <h4>Contacto</h4>
            <ul>
              <li><a href={waUrl(cfg.whatsapp)} target="_blank" rel="noopener">WhatsApp {cfg.whatsappTexto}</a></li>
              <li><a href={`https://www.instagram.com/${cfg.instagram}/`} target="_blank" rel="noopener">Instagram @{cfg.instagram}</a></li>
              {cfg.correo && <li><a href={'mailto:' + cfg.correo}>{cfg.correo}</a></li>}
              <li>{cfg.direccion}, {cfg.comuna}</li>
              <li>Lun a vie 09:00–21:00 · Sáb 09:00–14:00</li>
            </ul>
          </div>
          <div>
            <h4>Explorar</h4>
            <ul>
              <li><a href="#buscar">¿Qué estás buscando?</a></li>
              <li><a href="#servicios">Carta de servicios</a></li>
              <li><a href="#agenda">Agenda</a></li>
              <li><a href="#politicas">Políticas de atención y reserva</a></li>
              <li><button className="link" style={{ color: 'inherit' }} onClick={() => abrir('mPriv')}>Política de privacidad y datos</button></li>
              <li><button className="link" style={{ color: 'inherit' }} onClick={() => abrir('mPromo')}>Obtén tu descuento</button></li>
            </ul>
          </div>
        </div>
        <div className="copy">
          <span>© {new Date().getFullYear()} ITHAMAR · Ithamar.cl · <a className="admin-link" href="/admin/" rel="nofollow">🔒 Acceso administración</a></span>
          <a className="rids" href="https://www.rids.cl" target="_blank" rel="noopener" aria-label="Sitio creado por RiDs, Soluciones Integrales de Tecnología"><span>Sitio creado por</span><img src="/img/rids.png" alt="" width="28" height="28" /><b>RiDs</b></a>
        </div>
      </div>
    </footer>
  );
}

export function Flotantes() {
  const { cfg, abrir } = useSitio();
  return (
    <>
      {cfg.promoActiva && <button className="promo-pill" onClick={() => abrir('mPromo')} aria-label="Obtener descuento de bienvenida"><b>{cfg.descuento}%</b><span>dcto.</span></button>}
      <a className="wa-float" href={waUrl(cfg.whatsapp)} target="_blank" rel="noopener" aria-label="WhatsApp">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="#fff"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z" /></svg>
      </a>
    </>
  );
}
