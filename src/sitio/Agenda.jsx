import { useEffect, useRef, useState } from 'react';
import { useSitio, PLANES, precioTxt, valorAgenda, detalleAgenda, calculoAgenda } from './contexto.js';
import { api, ev } from '../lib/api.js';
import { clp, DN, MN, isoLocal } from '../lib/formato.js';

const PASOS = ['Lugar', 'Servicio', 'Fecha y hora', 'Confirmar'];

export default function Agenda() {
  const { cfg, cat, servicios, st, setSt, form, setForm, svcBy, abrir, abrirWA, guardarLead, olvidarLead, leadId } = useSitio();
  const [err, setErr] = useState({ t: '', ok: false });
  const [ocupados, setOcupados] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const inicio = useRef(false), hecha = useRef(false);
  const s = svcBy(st.svc);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const go = (n) => { setErr({ t: '', ok: false }); setSt((p) => ({ ...p, step: n })); };
  const modeTxt = () => (st.mode === 'box' ? `Casa Mora · ${cfg.direccion}, ${cfg.comuna}` : 'A domicilio');

  /* Disponibilidad del día elegido */
  useEffect(() => {
    if (!st.date) return undefined;
    let vivo = true; setOcupados([]);
    api('/api/disponibilidad?fecha=' + st.date).then((d) => vivo && setOcupados(d.ocupados || [])).catch(() => {});
    return () => { vivo = false; };
  }, [st.date]);

  /* Recuperación de reservas: solo si la persona lo autorizó */
  const ultimo = useRef({});
  ultimo.current = { st, form, s };
  const leadDesdeAgenda = (paso, f = form) => {
    if (!f.rec) return;
    const tel = f.fono.trim(), mail = f.mail.trim(); if (!tel && !mail) return;
    const { st: a, s: sv } = ultimo.current;
    guardarLead({ nombre: f.nombre.trim(), telefono: tel, correo: mail, servicio: sv ? detalleAgenda(a, sv) : '', valor: valorAgenda(a, sv, cfg), modalidad: a.mode, paso, origen: 'agenda', consentimientoContacto: true, aceptaSeguimiento: f.seg });
  };
  useEffect(() => {
    const vis = () => {
      const { st: a, form: f } = ultimo.current;
      if (document.visibilityState === 'hidden' && a.step === 4 && !hecha.current && f.rec) leadDesdeAgenda('salió sin terminar', f);
    };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }); // usa siempre el estado más reciente

  /* Paso 1 */
  const elegirModo = (m) => { setSt((p) => ({ ...p, mode: m })); setErr({ t: '', ok: false }); setTimeout(() => go(2), 250); };

  /* Paso 2 */
  const agendables = servicios.filter((x) => x.tipo !== 'producto');
  const op = s?.opciones?.find((x) => x.nombre === st.opt);
  const conComplemento = s && ['masajes', 'experiencias'].includes(s.categoria) && cfg.complementos;
  const valor = valorAgenda(st, s, cfg);

  /* Paso 3 */
  const dias = [];
  const hoy = new Date();
  for (let i = 1; i <= cfg.diasAnticipacion; i++) {
    const d = new Date(hoy); d.setDate(hoy.getDate() + i);
    dias.push({ v: isoLocal(d), w: d.getDay(), n: d.getDate(), m: MN[d.getMonth()], t: `${DN[d.getDay()]} ${d.getDate()} ${MN[d.getMonth()]}`, off: !cfg.diasAtencion.includes(d.getDay()) });
  }
  const horas = st.w === 6 ? cfg.horariosSabado : cfg.horarios;

  /* Paso 4 */
  const c = calculoAgenda(st, s, cfg, form.cod);

  const siguiente = async () => {
    const e = (t) => setErr({ t, ok: false });
    setErr({ t: '', ok: false });
    if (!inicio.current) { inicio.current = true; ev('agenda_inicio'); }
    if (st.step === 1 && !st.mode) return e('Elige dónde quieres atenderte');
    if (st.step === 2) {
      if (!s) return e('Elige un servicio');
      if (s.opciones?.length && !st.opt) return e('Elige una opción del servicio');
      if (s.soloCasaMora && st.mode === 'domicilio') return e(s.nombre + ' se realiza solo en Casa Mora. Vuelve al paso 1 y elige Casa Mora.');
    }
    if (st.step === 3 && (!st.date || !st.time)) return e('Elige un día y un horario');
    if (st.step < 4) return go(st.step + 1);

    const r = {
      servicio: detalleAgenda(st, s), modalidad: st.mode, fecha: st.date, hora: st.time,
      nombre: form.nombre.trim(), telefono: form.fono.trim(), correo: form.mail.trim(), direccion: form.dir.trim(), antecedentes: form.nota.trim(),
      consentimiento: form.consent, valor: c.total, abono: c.abono, codigo: c.okCod ? c.cod : '', aceptaSeguimiento: form.seg, leadId: leadId.current || '',
    };
    if (!r.nombre || !r.telefono) return e('Completa tu nombre y teléfono');
    if (st.mode === 'domicilio' && !r.direccion) return e('Indica la dirección y comuna para el domicilio');
    if (!form.pol) return e('Acepta las políticas de atención y reserva para continuar');
    if (!r.consentimiento) return e('Acepta la Política de Privacidad para continuar');

    const w = window.open('about:blank', '_blank'); // se abre ahora para que el navegador no la bloquee
    setEnviando(true);
    try { await api('/api/reservas', { method: 'POST', body: r }); }
    catch (x) {
      setEnviando(false); if (w) w.close();
      if (x.status === 409) setOcupados((o) => [...o, st.time]);
      return e(x.message);
    }
    setEnviando(false);
    let msg = `Hola ITHAMAR 🌷 Quiero agendar:\n\n• Servicio: ${r.servicio}\n• Lugar: ${modeTxt()}\n• Fecha: ${st.dateTxt}\n• Hora: ${r.hora} hrs\n\n• Valor: ${clp(c.v)}`;
    if (c.desc) msg += `\n• Descuento bienvenida (${r.codigo}): −${clp(c.desc)}`;
    if (st.mode === 'domicilio') msg += `\n• Traslado: desde ${clp(cfg.recargoDomicilio)} según sector`;
    msg += `\n• Total: ${clp(c.total)}\n• Abono ${cfg.abonoPct}% para confirmar: ${clp(c.abono)}\n\n• Nombre: ${r.nombre}\n• Teléfono: ${r.telefono}`;
    if (r.correo) msg += `\n• Correo: ${r.correo}`;
    if (r.direccion) msg += `\n• Dirección: ${r.direccion}`;
    if (r.antecedentes) msg += `\n• Antecedentes: ${r.antecedentes}`;
    msg += '\n\nQuedo atenta a los datos para transferir el abono.';
    hecha.current = true; olvidarLead();
    setErr({ t: '¡Listo! Te llevamos a WhatsApp para confirmar y abonar 🌷', ok: true });
    abrirWA(msg, w);
    return undefined;
  };

  return (
    <section className="booking" id="agenda">
      <div className="wrap">
        <div className="center reveal">
          <span className="eyebrow">Reserva en 4 pasos</span>
          <h2 className="title">Agenda tu <em>sesión</em></h2>
          <p className="lead">Elige dónde, qué y cuándo. Te enviamos a WhatsApp con todo listo para confirmar: tu hora queda reservada con un abono del {cfg.abonoPct}% del valor.</p>
        </div>
        <div className="book-card reveal">
          <div className="steps">
            {PASOS.map((p, i) => <div key={p} className={'step' + (i + 1 <= st.step ? ' on' : '')}><i>{i + 1}</i><span>{p}</span></div>)}
          </div>

          <div className={'pane' + (st.step === 1 ? ' on' : '')}>
            <h3>¿Dónde te atendemos?</h3>
            <div className="opts two">
              <button className={'opt' + (st.mode === 'box' ? ' sel' : '')} onClick={() => elegirModo('box')}><b>Casa Mora</b><small>{cfg.direccion}, {cfg.comuna}</small></button>
              <button className={'opt' + (st.mode === 'domicilio' ? ' sel' : '')} onClick={() => elegirModo('domicilio')}><b>A domicilio</b><small>Traslado desde <span className="nw">{clp(cfg.recargoDomicilio)}</span> según sector</small></button>
            </div>
          </div>

          <div className={'pane' + (st.step === 2 ? ' on' : '')}>
            <h3>Elige tu servicio</h3>
            <div className="form">
              <select className="full" aria-label="Servicio" value={st.svc || ''} onChange={(e) => { setSt((p) => ({ ...p, svc: e.target.value || null, opt: null, plan: 'sesion', add: '' })); setErr({ t: '', ok: false }); }}>
                <option value="">Elige un servicio…</option>
                {cat.categorias.filter((k) => agendables.some((x) => x.categoria === k.id)).map((k) => (
                  <optgroup key={k.id} label={k.nombre}>
                    {agendables.filter((x) => x.categoria === k.id).map((x) => <option key={x.id} value={x.id}>{x.nombre}{x.duracion ? ' · ' + x.duracion : ''} · {precioTxt(x)}</option>)}
                  </optgroup>
                ))}
              </select>
              {s?.opciones?.length > 0 && (
                <select className="full" aria-label="Opción" value={st.opt || ''} onChange={(e) => setSt((p) => ({ ...p, opt: e.target.value || null, plan: 'sesion' }))}>
                  <option value="">Elige una opción…</option>
                  {s.opciones.map((x) => <option key={x.nombre}>{x.nombre}</option>)}
                </select>
              )}
              {op?.pack3 > 0 && (
                <select className="full" aria-label="Sesión o pack" value={st.plan} onChange={(e) => setSt((p) => ({ ...p, plan: e.target.value }))}>
                  {Object.entries(PLANES).map(([k, v]) => <option key={k} value={k}>{v} · {clp(k === 'sesion' ? op.precio : op[k])}</option>)}
                </select>
              )}
              {conComplemento && (
                <select className="full" aria-label="Complemento opcional" value={st.add} onChange={(e) => setSt((p) => ({ ...p, add: e.target.value }))}>
                  <option value="">Sin complemento</option>
                  {cfg.complementos.items.map((i) => <option key={i} value={i}>+ {i} ({clp(cfg.complementos.precio)}, {cfg.complementos.minutos} min)</option>)}
                </select>
              )}
            </div>
            {s && (
              <div className="svc-info">
                <p>{s.descripcion}</p>
                {valor > 0 && <p className="v">Valor: <b>{clp(valor)}</b></p>}
                {s.soloCasaMora && <p className="warn">Se realiza solo de forma presencial en Casa Mora.</p>}
              </div>
            )}
          </div>

          <div className={'pane' + (st.step === 3 ? ' on' : '')}>
            <h3>Fecha y horario preferido</h3>
            <span className="lbl">Próximos días</span>
            <div className="days">
              {dias.map((d) => (
                <button key={d.v} className={'day' + (st.date === d.v ? ' sel' : '')} disabled={d.off}
                  onClick={() => { setSt((p) => ({ ...p, date: d.v, dateTxt: d.t, w: d.w, time: null })); setErr({ t: '', ok: false }); }}>
                  <small>{DN[d.w]}</small><b>{d.n}</b><small>{d.m}</small>
                </button>
              ))}
            </div>
            <span className="lbl">Horario</span>
            <div className="times">
              {!st.date ? <p className="hint-s">Elige primero un día.</p> : horas.map((t) => (
                <button key={t} className={'time' + (st.time === t ? ' sel' : '')} disabled={ocupados.includes(t)} title={ocupados.includes(t) ? 'Horario tomado' : undefined}
                  onClick={() => { setSt((p) => ({ ...p, time: t })); setErr({ t: '', ok: false }); }}>{t}</button>
              ))}
            </div>
          </div>

          <div className={'pane' + (st.step === 4 ? ' on' : '')}>
            <h3>Tus datos</h3>
            <div className="form">
              <input value={form.nombre} onChange={set('nombre')} placeholder="Nombre y apellido *" autoComplete="name" maxLength={100} />
              <input value={form.fono} onChange={set('fono')} onBlur={() => leadDesdeAgenda('datos')} placeholder="Teléfono *" inputMode="tel" autoComplete="tel" maxLength={30} />
              <input value={form.mail} onChange={set('mail')} onBlur={() => leadDesdeAgenda('datos')} className="full" placeholder="Correo electrónico" autoComplete="email" maxLength={120} />
              {st.mode === 'domicilio' && <input value={form.dir} onChange={set('dir')} className="full" placeholder="Dirección y comuna (para domicilio) *" autoComplete="street-address" maxLength={200} />}
              <input value={form.cod} onChange={set('cod')} className="full" placeholder="Código de bienvenida (si te suscribiste)" autoCapitalize="characters" maxLength={30} />
              <textarea value={form.nota} onChange={set('nota')} className="full" rows="3" maxLength={1000} placeholder="Antecedentes a considerar: lesión, cirugía reciente, embarazo, alergias, medicamentos u otra condición" />
              <label className="chk full"><input type="checkbox" checked={form.rec} onChange={(e) => { const f = { ...form, rec: e.target.checked }; setForm(f); leadDesdeAgenda('datos', f); }} /> <span>Si no alcanzo a terminar, pueden contactarme por WhatsApp o correo para ayudarme con mi reserva.</span></label>
              <label className="chk full"><input type="checkbox" checked={form.seg} onChange={set('seg')} /> <span>Quiero recibir un recordatorio mensual para volver a cuidarme (puedo darme de baja cuando quiera).</span></label>
              <label className="chk full"><input type="checkbox" checked={form.pol} onChange={set('pol')} /> <span>Conozco y acepto las <a href="#politicas">políticas de atención y reserva</a>, incluido el abono para confirmar. *</span></label>
              <label className="chk full"><input type="checkbox" checked={form.consent} onChange={set('consent')} /> <span>Acepto la <button type="button" className="link" onClick={() => abrir('mPriv')}>Política de Privacidad</button> y autorizo a ITHAMAR a tratar mis datos, incluidos los antecedentes de salud que informe, solo para agendar y adaptar mi sesión. *</span></label>
            </div>
            {st.step === 4 && s && (
              <div className="summary">
                <div className="sum-row"><span>{detalleAgenda(st, s)}</span><b>{clp(c.v)}</b></div>
                {c.desc > 0 ? <div className="sum-row ok"><span>Descuento de bienvenida {cfg.descuento}%</span><b>− {clp(c.desc)}</b></div>
                  : (c.cod && !c.okCod && <div className="sum-row muted"><span>{st.plan !== 'sesion' ? 'El código no es acumulable con packs' : 'Código no válido'}</span><b /></div>)}
                {st.mode === 'domicilio' && <div className="sum-row muted"><span>Traslado a domicilio (según sector)</span><b>desde {clp(cfg.recargoDomicilio)}</b></div>}
                <div className="sum-row tot"><span>Total {st.mode === 'domicilio' ? '(sin traslado)' : ''}</span><b>{clp(c.total)}</b></div>
                <div className="sum-abono"><span>Abono para confirmar tu hora ({cfg.abonoPct}%)</span><b>{clp(c.abono)}</b></div>
                <p className="small muted">{modeTxt()} · {st.dateTxt} a las {st.time} hrs. Te enviaremos por WhatsApp los datos para transferir el abono.</p>
              </div>
            )}
          </div>

          <p className="err" role="status">{err.ok ? <span style={{ color: 'var(--violeta)' }}>{err.t}</span> : err.t}</p>
          <div className="nav-btns">
            <button className="btn btn-ghost" style={{ visibility: st.step > 1 ? 'visible' : 'hidden' }} onClick={() => go(st.step - 1)}>← Atrás</button>
            <button className="btn btn-primary" disabled={enviando} onClick={siguiente}>{st.step === 4 ? (enviando ? 'Enviando…' : 'Enviar y abonar por WhatsApp') : 'Continuar →'}</button>
          </div>
        </div>
      </div>
    </section>
  );
}
