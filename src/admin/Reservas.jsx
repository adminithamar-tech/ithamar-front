import { useState } from 'react';
import { useAdmin } from './AdminApp.jsx';
import { apiUrl } from '../lib/api.js';
import { clpA, fmtD, hoyLocal } from '../lib/formato.js';

const ESTADOS = ['pendiente', 'confirmada', 'realizada', 'cancelada'];
const ordenar = (a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora);

function waCliente(r) {
  const wa = (r.telefono || '').replace(/\D/g, ''); const n = wa.length === 9 ? '56' + wa : wa;
  if (!n) return '';
  return `https://wa.me/${n}?text=${encodeURIComponent(`Hola ${r.nombre}, te escribimos de ITHAMAR 🌷 Confirmamos tu ${r.servicio} el ${fmtD(r.fecha)} a las ${r.hora} hrs.`)}`;
}

export function FilaReserva({ r }) {
  const { llamar, setD, toast } = useAdmin();
  const reemplazar = (nuevo) => setD((d) => ({ ...d, reservas: d.reservas.map((x) => (x.id === r.id ? { ...x, ...nuevo } : x)) }));
  const cambiarEstado = async (estado) => {
    try { reemplazar(await llamar('/api/admin/reservas/' + r.id, { method: 'PUT', body: { estado } })); toast('Estado actualizado'); } catch (e) { toast(e.message); }
  };
  const nota = async () => {
    const n = prompt('Nota interna (solo la ves tú):', r.notaInterna || ''); if (n === null) return;
    try { reemplazar(await llamar('/api/admin/reservas/' + r.id, { method: 'PUT', body: { notaInterna: n } })); toast('Nota guardada'); } catch (e) { toast(e.message); }
  };
  const eliminar = async () => {
    if (!confirm(`¿Eliminar la reserva de ${r.nombre}? Se borran sus datos y no se puede deshacer.`)) return;
    try { await llamar('/api/admin/reservas/' + r.id, { method: 'DELETE' }); setD((d) => ({ ...d, reservas: d.reservas.filter((x) => x.id !== r.id) })); toast('Reserva eliminada'); } catch (e) { toast(e.message); }
  };
  const wa = waCliente(r);
  return (
    <div className="row">
      <div className="when"><b>{fmtD(r.fecha)}</b><small>{r.hora} hrs</small><div style={{ marginTop: 6 }}><span className={'badge b-' + r.estado}>{r.estado}</span></div></div>
      <div className="who">
        <b>{r.nombre}</b> · {r.servicio}
        {r.valor ? <p>Valor {clpA(r.valor)} · Abono {clpA(r.abono)}{r.codigo ? ' · Código ' + r.codigo : ''}</p> : null}
        <p>{r.modalidad === 'domicilio' ? '🏠 Domicilio: ' + (r.direccion || '') : '📍 Box'} · {r.telefono}{r.correo ? ' · ' + r.correo : ''}</p>
        {r.antecedentes && <div className="note"><b>Antecedentes:</b> {r.antecedentes}</div>}
        {r.notaInterna && <div className="note"><b>Nota interna:</b> {r.notaInterna}</div>}
      </div>
      <div className="acts">
        <select value={r.estado} onChange={(e) => cambiarEstado(e.target.value)} style={{ width: 'auto', padding: '6px 10px', fontSize: '.82rem' }} aria-label="Estado">
          {ESTADOS.map((s) => <option key={s}>{s}</option>)}
        </select>
        {wa && <a className="btn sm" target="_blank" rel="noopener" href={wa}>WhatsApp</a>}
        <button className="btn ghost sm" onClick={nota}>Nota</button>
        <button className="btn danger sm" onClick={eliminar}>Eliminar</button>
      </div>
    </div>
  );
}

export function Inicio() {
  const { D, abrirNueva } = useAdmin();
  const t = hoyLocal(), act = D.reservas.filter((r) => r.estado !== 'cancelada');
  const k = [
    [D.reservas.filter((r) => r.estado === 'pendiente').length, 'Pendientes por confirmar'],
    [act.filter((r) => r.fecha === t).length, 'Sesiones hoy'],
    [act.filter((r) => r.fecha >= t).length, 'Próximas sesiones'],
    [D.suscriptores.length, 'Suscriptores'],
  ];
  const prox = act.filter((r) => r.fecha >= t).sort(ordenar).slice(0, 6);
  return (
    <section>
      <div className="sec-h"><h2>Hola 🌷</h2></div>
      <div className="kpis">{k.map(([n, l]) => <div className="kpi" key={l}><b>{n}</b><span>{l}</span></div>)}</div>
      <div className="sec-h"><h3 style={{ fontSize: '1.5rem' }}>Próximas sesiones</h3><button className="btn sm" onClick={abrirNueva}>+ Agendar manualmente</button></div>
      <div className="list">{prox.length ? prox.map((r) => <FilaReserva key={r.id} r={r} />) : <div className="empty">No hay sesiones próximas todavía.</div>}</div>
    </section>
  );
}

const FILTROS = [['proximas', 'Próximas'], ['pendiente', 'Pendientes'], ['confirmada', 'Confirmadas'], ['realizada', 'Realizadas'], ['cancelada', 'Canceladas'], ['todas', 'Todas']];
export function Reservas() {
  const { D, abrirNueva } = useAdmin();
  const [f, setF] = useState('proximas');
  const t = hoyLocal();
  let l = D.reservas;
  if (f === 'proximas') l = l.filter((r) => r.fecha >= t && r.estado !== 'cancelada');
  else if (f !== 'todas') l = l.filter((r) => r.estado === f);
  l = [...l].sort(ordenar);
  if (['todas', 'realizada', 'cancelada'].includes(f)) l.reverse();
  return (
    <section>
      <div className="sec-h"><h2>Reservas</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="btn sm" onClick={abrirNueva}>+ Nueva</button><a className="btn ghost sm" href={apiUrl('/api/admin/export/reservas.csv')}>Descargar Excel (CSV)</a></div>
      </div>
      <div className="filters">{FILTROS.map(([k, n]) => <button key={k} className={'chip' + (f === k ? ' on' : '')} onClick={() => setF(k)}>{n}</button>)}</div>
      <div className="list">{l.length ? l.map((r) => <FilaReserva key={r.id} r={r} />) : <div className="empty">No hay reservas en esta vista.</div>}</div>
    </section>
  );
}

export function NuevaReserva({ onCerrar }) {
  const { D, setD, llamar, toast } = useAdmin();
  const [n, setN] = useState({ servicio: D.servicios[0]?.nombre || '', modalidad: 'box', estado: 'confirmada', fecha: hoyLocal(), hora: '', nombre: '', telefono: '', correo: '', direccion: '', notaInterna: '' });
  const [msg, setMsg] = useState('');
  const set = (k) => (e) => setN((x) => ({ ...x, [k]: e.target.value }));
  const guardar = async (e) => {
    e.preventDefault(); setMsg('');
    try {
      const { estado, ...body } = n;
      let r = await llamar('/api/admin/reservas', { method: 'POST', body });
      if (estado !== 'confirmada') r = { ...r, ...(await llamar('/api/admin/reservas/' + r.id, { method: 'PUT', body: { estado } })) };
      setD((d) => ({ ...d, reservas: [...d.reservas, r] }));
      onCerrar(); toast('Reserva agendada');
    } catch (x) { setMsg(x.message); }
  };
  return (
    <div className="modal open" onClick={(e) => { if (e.target === e.currentTarget) onCerrar(); }}>
      <form className="card" onSubmit={guardar}>
        <h3 style={{ fontSize: '1.6rem' }}>Agendar manualmente</h3>
        <label>Servicio</label><select value={n.servicio} onChange={set('servicio')}>{D.servicios.map((s) => <option key={s.id}>{s.nombre}</option>)}</select>
        <div className="grid2">
          <div><label>Modalidad</label><select value={n.modalidad} onChange={set('modalidad')}><option value="box">Box</option><option value="domicilio">Domicilio</option></select></div>
          <div><label>Estado</label><select value={n.estado} onChange={set('estado')}><option value="confirmada">Confirmada</option><option value="pendiente">Pendiente</option></select></div>
        </div>
        <div className="grid2">
          <div><label>Fecha</label><input type="date" value={n.fecha} onChange={set('fecha')} required /></div>
          <div><label>Hora</label><input type="time" value={n.hora} onChange={set('hora')} required /></div>
        </div>
        <label>Nombre</label><input value={n.nombre} onChange={set('nombre')} required maxLength={100} />
        <div className="grid2">
          <div><label>Teléfono</label><input value={n.telefono} onChange={set('telefono')} maxLength={30} /></div>
          <div><label>Correo</label><input type="email" value={n.correo} onChange={set('correo')} maxLength={120} /></div>
        </div>
        <label>Dirección (domicilio)</label><input value={n.direccion} onChange={set('direccion')} maxLength={200} />
        <label>Nota interna</label><textarea rows="2" value={n.notaInterna} onChange={set('notaInterna')} maxLength={1000} />
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}><button type="button" className="btn ghost" onClick={onCerrar}>Cancelar</button><button className="btn">Guardar</button></div>
        <p className="msg">{msg}</p>
      </form>
    </div>
  );
}
