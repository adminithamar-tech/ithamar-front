import { useEffect, useRef, useState } from 'react';
import { useSitio, precioTxt } from './contexto.js';
import { Modal } from './Modales.jsx';
import { imgSrc, ev } from '../lib/api.js';
import { clp } from '../lib/formato.js';

/* Asistente guiado: pregunta, recomienda y acompaña hasta la reserva */
const minutos = (s) => parseInt(s.duracion || s.opciones?.[0]?.duracion || '', 10) || 60;

function recomendar(r, servicios) {
  let c = servicios.filter((s) => s.tipo !== 'producto');
  if (r.lugar === 'domicilio') c = c.filter((s) => !s.soloCasaMora);
  if (r.cond === 'embarazo') c = c.filter((s) => (s.necesidades || []).includes('embarazo') || (s.categoria === 'holisticas' && !/auriculo|biomagnet/i.test(s.nombre)));
  if (r.cond === 'postop') c = c.filter((s) => s.categoria !== 'reductivo');
  const sc = (s) => {
    let p = 0; const n = s.necesidades || [];
    if (n.includes(r.need)) p += 6;
    if (r.cond === 'embarazo' && n.includes('embarazo')) p += 8;
    if (r.cond === 'postop' && s.categoria === 'drenaje') p += 6;
    const m = minutos(s);
    if (r.tiempo === 'corto' && m <= 60) p += 2;
    if (r.tiempo === 'medio' && m >= 75 && m <= 90) p += 2;
    if (r.tiempo === 'largo' && m >= 90) p += 3;
    if (s.destacado && r.tiempo !== 'corto') p += 1;
    return p;
  };
  return c.map((s) => [s, sc(s)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).map((x) => x[0]).slice(0, 3);
}

export default function Asistente({ abierto, version }) {
  const { cfg, cat, servicios, cerrar, abrir, abrirWA, pickSvc, setSt, setForm, guardarLead, irA } = useSitio();
  const [paso, setPaso] = useState(0);
  const [r, setR] = useState({});
  const [lead, setLead] = useState({ nom: '', tel: '', ok: false, msg: '', exito: false });
  const primera = useRef(null);
  const registrado = useRef(false);

  useEffect(() => { setPaso(0); setR({}); setLead({ nom: '', tel: '', ok: false, msg: '', exito: false }); registrado.current = false; }, [version]);
  useEffect(() => { if (abierto) primera.current?.focus(); }, [abierto, paso]);

  const PREG = [
    { k: 'need', q: '¿Qué necesitas hoy?', ops: cat.necesidades.map((n) => [n.id, n.titulo, n.texto]) },
    { k: 'lugar', q: '¿Dónde prefieres atenderte?', ops: [['box', 'En Casa Mora', `${cfg.direccion}, ${cfg.comuna}`], ['domicilio', 'En mi casa', 'Traslado desde ' + clp(cfg.recargoDomicilio) + ' según sector'], ['igual', 'Me da igual', '']] },
    { k: 'tiempo', q: '¿Cuánto tiempo tienes?', ops: [['corto', '45 a 60 minutos', ''], ['medio', '75 a 90 minutos', ''], ['largo', '2 horas o más', 'Una experiencia completa'], ['nose', 'No sé, recomiéndame', '']] },
    { k: 'cond', q: '¿Hay algo que debamos considerar?', ops: [['ninguna', 'Nada en especial', ''], ['embarazo', 'Estoy embarazada', ''], ['postop', 'Cirugía reciente o condición médica', 'Lesión, tratamiento o postoperatorio']] },
  ];

  const responder = (P, v) => {
    if (P.k === 'need') {
      const n = cat.necesidades.find((x) => x.id === v);
      if (n?.ir) { cerrar('mAsis'); irA(n.ir); return; }
    }
    setR((x) => ({ ...x, [P.k]: v })); setPaso((p) => p + 1);
  };

  const terminado = paso >= PREG.length;
  const rec = terminado ? recomendar(r, servicios) : [];
  useEffect(() => {
    if (terminado && !registrado.current) { registrado.current = true; ev('asistente_resultado', rec[0] ? rec[0].nombre : 'sin resultado'); }
  }, [terminado]); // eslint-disable-line react-hooks/exhaustive-deps

  const elegir = (id) => {
    cerrar('mAsis');
    if (r.lugar && r.lugar !== 'igual') setSt((p) => ({ ...p, mode: r.lugar }));
    if (r.cond && r.cond !== 'ninguna') setForm((f) => (f.nota ? f : { ...f, nota: r.cond === 'embarazo' ? 'Embarazo (semanas: )' : 'Cirugía reciente o condición médica: ' }));
    // pickSvc decide el paso según la modalidad: se llama después de fijarla
    setTimeout(() => pickSvc(id), 0);
  };

  const pedirContacto = async (m) => {
    const nom = lead.nom.trim(), tel = lead.tel.trim();
    if (!tel) return setLead((l) => ({ ...l, msg: 'Escribe tu WhatsApp para poder contactarte', exito: false }));
    if (!lead.ok) return setLead((l) => ({ ...l, msg: 'Necesitamos tu autorización para contactarte', exito: false }));
    await guardarLead({ nombre: nom, telefono: tel, servicio: m.nombre, paso: 'asistente', origen: 'asistente', modalidad: r.lugar === 'igual' ? '' : r.lugar, consentimientoContacto: true });
    setLead((l) => ({ ...l, msg: '¡Gracias! Lydda te escribirá pronto 🌷', exito: true }));
    setForm((f) => ({ ...f, nombre: f.nombre || nom, fono: f.fono || tel, rec: true }));
    return undefined;
  };

  let cuerpo;
  if (!terminado) {
    const P = PREG[paso];
    cuerpo = (
      <>
        <p className="asis-q">{P.q}</p>
        <div className="asis-ops">
          {P.ops.map(([v, t, d], i) => <button key={v} ref={i === 0 ? primera : undefined} className="asis-op" onClick={() => responder(P, v)}>{t}{d && <small>{d}</small>}</button>)}
        </div>
        <div className="asis-nav">
          {paso ? <button className="btn btn-link" onClick={() => setPaso((p) => p - 1)}>← Atrás</button> : <span />}
          <span className="small muted">Paso {paso + 1} de {PREG.length}</span>
        </div>
      </>
    );
  } else if (!rec.length) {
    cuerpo = (
      <>
        <p className="asis-q">Quiero ayudarte personalmente</p>
        <p className="small muted">Para tu caso es mejor conversarlo. Escríbeme y te recomiendo la terapia adecuada.</p>
        <div className="asis-cta"><button className="btn btn-primary" onClick={() => abrirWA('Hola Lydda 🌷 Usé el asistente de la web y quiero que me recomiendes una terapia.')}>Hablar con Lydda por WhatsApp</button></div>
      </>
    );
  } else {
    const [m, ...alts] = rec;
    const n = cat.necesidades.find((x) => x.id === r.need) || {};
    cuerpo = (
      <>
        <p className="asis-q">Te recomiendo</p>
        <div className="asis-res">
          <img src={imgSrc(m.imagen)} alt="" />
          <div>
            <h4>{m.nombre}</h4>
            <p className="why">Porque buscas: {(n.titulo || '').toLowerCase()}</p>
            <p>{m.descripcion}</p>
            {m.incluye && <p><b>Incluye:</b> {m.incluye}</p>}
            <p className="pr">{precioTxt(m)}{m.duracion ? ' · ' + m.duracion : ''}</p>
          </div>
        </div>
        {r.cond === 'postop' && <div className="asis-warn">Por tu condición, la sesión requiere evaluación previa y, si es postoperatorio, autorización médica. Lydda lo revisará contigo antes de confirmar.</div>}
        {r.cond === 'embarazo' && <div className="asis-warn">Se realiza en camilla especial con cojines de soporte. Cuéntanos tus semanas de embarazo al reservar.</div>}
        <div className="asis-cta"><button className="btn btn-primary" onClick={() => elegir(m.id)}>Reservar este</button><button className="btn btn-link" onClick={() => { setPaso(0); setR({}); registrado.current = false; }}>Volver a empezar</button></div>
        {alts.length > 0 && (
          <>
            <p className="small muted" style={{ marginTop: 16 }}>También te pueden servir:</p>
            <div className="asis-alt">{alts.map((s) => <button key={s.id} onClick={() => elegir(s.id)}><b>{s.nombre}</b><span>{precioTxt(s)}{s.duracion ? ' · ' + s.duracion : ''}</span></button>)}</div>
          </>
        )}
        <div className="asis-help">
          <p>¿Prefieres que Lydda te ayude a terminar tu reserva? Déjanos tu contacto y te escribimos.</p>
          <div className="row2">
            <input type="text" value={lead.nom} onChange={(e) => setLead((l) => ({ ...l, nom: e.target.value }))} placeholder="Tu nombre" autoComplete="given-name" maxLength={100} />
            <input type="tel" value={lead.tel} onChange={(e) => setLead((l) => ({ ...l, tel: e.target.value }))} placeholder="Tu WhatsApp" autoComplete="tel" maxLength={30} />
          </div>
          <label className="chk"><input type="checkbox" checked={lead.ok} onChange={(e) => setLead((l) => ({ ...l, ok: e.target.checked }))} /> <span>Autorizo a ITHAMAR a contactarme por WhatsApp o correo para ayudarme con esta reserva, según la <button type="button" className="link" onClick={() => abrir('mPriv')}>Política de Privacidad</button>.</span></label>
          <div className="asis-cta"><button className="btn btn-ghost sm" onClick={() => pedirContacto(m)}>Quiero que me contacten</button><button className="btn btn-link" onClick={() => abrirWA(`Hola Lydda 🌷 El asistente de la web me recomendó ${m.nombre}. ¿Me ayudas a reservar?`)}>Escribir yo a Lydda ahora</button></div>
          <p className="err">{lead.exito ? <span style={{ color: 'var(--violeta)' }}>{lead.msg}</span> : lead.msg}</p>
        </div>
      </>
    );
  }

  return (
    <Modal id="mAsis" abierto={abierto} clase="asis" etiqueta="asisT">
      <div className="asis-bd">
        <div className="asis-top"><img src="/img/fotos/lydda-portada.webp" alt="" className="asis-av" /><div><span className="eyebrow">Te ayudo a elegir</span><h3 id="asisT">Encontremos tu sesión ideal</h3></div></div>
        <div className="asis-prog"><i style={{ width: Math.min(paso, PREG.length) / PREG.length * 100 + '%' }} /></div>
        <div>{cuerpo}</div>
      </div>
    </Modal>
  );
}
