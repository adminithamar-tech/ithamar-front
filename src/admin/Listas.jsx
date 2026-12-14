import { useAdmin } from './AdminApp.jsx';
import { apiUrl } from '../lib/api.js';
import { fmtT } from '../lib/formato.js';

/* ===== Suscriptores ===== */
export function Suscriptores() {
  const { D, setD, llamar, toast } = useAdmin();
  const lista = [...D.suscriptores].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const usado = async (s, v) => {
    try { const r = await llamar('/api/admin/suscriptores/' + s.id, { method: 'PUT', body: { usado: v } }); setD((d) => ({ ...d, suscriptores: d.suscriptores.map((x) => (x.id === s.id ? { ...x, ...r } : x)) })); toast('Actualizado'); } catch (e) { toast(e.message); }
  };
  const eliminar = async (s) => {
    if (!confirm(`¿Eliminar a ${s.nombre} de la lista? Se borran sus datos.`)) return;
    try { await llamar('/api/admin/suscriptores/' + s.id, { method: 'DELETE' }); setD((d) => ({ ...d, suscriptores: d.suscriptores.filter((x) => x.id !== s.id) })); toast('Suscriptor eliminado'); } catch (e) { toast(e.message); }
  };
  return (
    <section>
      <div className="sec-h"><h2>Suscriptores</h2><a className="btn ghost sm" href={apiUrl('/api/admin/export/suscriptores.csv')}>Descargar Excel (CSV)</a></div>
      {lista.length ? (
        <table>
          <thead><tr><th>Nombre</th><th>Correo</th><th>Teléfono</th><th>Fecha</th><th>Código</th><th /></tr></thead>
          <tbody>{lista.map((s) => (
            <tr key={s.id}>
              <td>{s.nombre}</td><td>{s.correo}</td><td>{s.telefono || '—'}</td><td>{s.fecha.slice(0, 10)}</td>
              <td><label className="sw" style={{ margin: 0 }}><input type="checkbox" checked={!!s.usado} onChange={(e) => usado(s, e.target.checked)} /> {s.codigo} {s.usado ? '(usado)' : ''}</label></td>
              <td><button className="btn danger sm" onClick={() => eliminar(s)}>Eliminar</button></td>
            </tr>
          ))}</tbody>
        </table>
      ) : <div className="empty">Aún no hay suscriptores.</div>}
    </section>
  );
}

/* ===== Gift cards ===== */
const ESTADOS_GC = ['pendiente', 'emitida', 'canjeada', 'vencida', 'cancelada'];
const BADGE_GC = { emitida: 'confirmada', canjeada: 'realizada', pendiente: 'pendiente' };

export function GiftCards() {
  const { D, setD, llamar, toast } = useAdmin();
  const lista = D.giftcards || [];
  const actualizar = async (g, body, msg) => {
    try { const r = await llamar('/api/admin/giftcards/' + g.id, { method: 'PUT', body }); setD((d) => ({ ...d, giftcards: d.giftcards.map((x) => (x.id === g.id ? { ...x, ...r } : x)) })); toast(msg); } catch (e) { toast(e.message); }
  };
  const nota = (g) => { const n = prompt('Nota interna:', g.notaInterna || ''); if (n !== null) actualizar(g, { notaInterna: n }, 'Nota guardada'); };
  const eliminar = async (g) => {
    if (!confirm('¿Eliminar esta gift card?')) return;
    try { await llamar('/api/admin/giftcards/' + g.id, { method: 'DELETE' }); setD((d) => ({ ...d, giftcards: d.giftcards.filter((x) => x.id !== g.id) })); toast('Eliminada'); } catch (e) { toast(e.message); }
  };
  return (
    <section>
      <div className="sec-h"><h2>Gift cards</h2></div>
      <p className="hint" style={{ margin: '-8px 0 16px', color: 'var(--tenue)', fontSize: '.85rem' }}>Al marcarla como <b>emitida</b> se fija la vigencia de 2 meses según tus políticas.</p>
      <div className="list">
        {lista.length ? lista.map((g) => (
          <div className="row" key={g.id}>
            <div className="when"><b>{g.codigo}</b><small>{fmtT(g.creada)}</small><div style={{ marginTop: 6 }}><span className={'badge b-' + (BADGE_GC[g.estado] || 'cancelada')}>{g.estado}</span></div></div>
            <div className="who">
              <b>{g.servicio}</b>
              <p>{g.para ? 'Para: ' + g.para : ''}{g.de ? ' · De: ' + g.de : ''}</p>
              {g.dedicatoria && <div className="note">“{g.dedicatoria}”</div>}
              {g.vence && <p>Emitida {g.emitida} · vence <b>{g.vence}</b></p>}
              {g.notaInterna && <div className="note"><b>Nota:</b> {g.notaInterna}</div>}
            </div>
            <div className="acts">
              <select value={g.estado} onChange={(e) => actualizar(g, { estado: e.target.value }, 'Gift card actualizada')} style={{ width: 'auto', padding: '6px 10px', fontSize: '.82rem' }} aria-label="Estado">
                {ESTADOS_GC.map((s) => <option key={s}>{s}</option>)}
              </select>
              <button className="btn ghost sm" onClick={() => nota(g)}>Nota</button>
              <button className="btn danger sm" onClick={() => eliminar(g)}>Eliminar</button>
            </div>
          </div>
        )) : <div className="empty">Aún no hay gift cards pedidas desde el sitio.</div>}
      </div>
    </section>
  );
}
