import { useCallback, useEffect, useState } from 'react';
import { useAdmin } from './AdminApp.jsx';
import { fmtD, fmtT } from '../lib/formato.js';

const aForm = (c) => ({
  activo: !!c.activo, horasAbandono: c.horasAbandono, maxRecordatorios: c.maxRecordatorios, horasEntreRecordatorios: c.horasEntreRecordatorios, diasSeguimiento: c.diasSeguimiento, urlSitio: c.urlSitio || '',
  asuntoAbandono: c.asuntoAbandono || '', plantillaAbandono: c.plantillaAbandono || '', asuntoSeguimiento: c.asuntoSeguimiento || '', plantillaSeguimiento: c.plantillaSeguimiento || '',
  smtp: { host: c.smtp?.host || '', port: c.smtp?.port || 465, usuario: c.smtp?.usuario || '', clave: c.smtp?.clave || '', remitente: c.smtp?.remitente || '' },
});

function Tarjeta({ x, tipo, onMarcar }) {
  return (
    <div className="row">
      <div className="when">
        <b>{tipo === 'abandono' ? fmtT(x.actualizado) : fmtD(x.ultimaVisita)}</b>
        <small>{tipo === 'abandono' ? `${x.paso || ''} · ${(x.recordatorios || []).length} recordatorio(s)` : `hace ${x.dias} días`}</small>
      </div>
      <div className="who"><b>{x.nombre || 'Sin nombre'}</b> · {x.servicio || ''}<p>{x.telefono || ''}{x.correo ? ' · ' + x.correo : ''}</p><div className="note">{x.mensaje}</div></div>
      <div className="acts">
        {x.whatsapp && <a className="btn sm" target="_blank" rel="noopener" href={x.whatsapp} onClick={() => setTimeout(() => onMarcar('enviado'), 800)}>Enviar por WhatsApp</a>}
        <button className="btn ghost sm" onClick={() => onMarcar('enviado')}>Marcar enviado</button>
        <button className="btn danger sm" onClick={() => onMarcar('descartar')}>{tipo === 'abandono' ? 'Descartar' : 'No volver a escribir'}</button>
      </div>
    </div>
  );
}

export default function Agente() {
  const { llamar, toast } = useAdmin();
  const [G, setG] = useState(null);
  const [f, setF] = useState(null);
  const cargar = useCallback(() => llamar('/api/admin/agente').then((g) => { setG(g); setF(aForm(g.config)); }).catch((e) => toast(e.message)), [llamar, toast]);
  useEffect(() => { cargar(); }, [cargar]);
  if (!G || !f) return <div className="empty">Cargando…</div>;

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const setS = (k) => (e) => setF((x) => ({ ...x, smtp: { ...x.smtp, [k]: e.target.value } }));
  const marcar = (tipo, id) => async (accion) => {
    try { await llamar('/api/admin/agente/marcar', { method: 'POST', body: { tipo, id, accion } }); toast(accion === 'descartar' ? 'Listo, no se le volverá a escribir' : 'Registrado como enviado'); cargar(); } catch (e) { toast(e.message); }
  };
  const guardar = async () => { try { await llamar('/api/admin/agente', { method: 'PUT', body: f }); toast('Agente guardado'); cargar(); } catch (e) { toast(e.message); } };
  const probar = async () => { try { await llamar('/api/admin/agente/prueba', { method: 'POST', body: {} }); toast('Correo de prueba enviado ✓'); } catch (e) { toast(e.message); } };

  const automatico = G.correoActivo && G.config.activo;
  const conv = G.leads.filter((l) => l.estado === 'convertido').length;
  return (
    <section>
      <div className="sec-h"><h2>Agente de seguimiento</h2><span className={'badge ' + (automatico ? 'b-confirmada' : 'b-pendiente')}>{automatico ? 'Envío automático activo' : 'Modo asistido (WhatsApp)'}</span></div>
      <p className="hint" style={{ margin: '-8px 0 18px', color: 'var(--tenue)', fontSize: '.86rem' }}>Detecta reservas que quedaron a medias y clientas que hace un mes no vuelven. Solo incluye a personas que autorizaron ser contactadas. Con el correo configurado envía los recordatorios por correo de forma automática; por WhatsApp te deja el mensaje listo para enviarlo con un clic.</p>
      <div className="kpis">
        {[[G.abandonados.length, 'Reservas sin terminar por recordar'], [G.seguimientos.length, 'Clientas para volver a invitar'], [G.leads.length, 'Contactos capturados'], [conv, 'Recuperados (terminaron su reserva)']]
          .map(([n, l]) => <div className="kpi" key={l}><b>{n}</b><span>{l}</span></div>)}
      </div>
      <h3 style={{ fontSize: '1.5rem', margin: '6px 0 10px' }}>Reservas sin terminar</h3>
      <div className="list">{G.abandonados.length ? G.abandonados.map((x) => <Tarjeta key={x.id} x={x} tipo="abandono" onMarcar={marcar('abandono', x.id)} />) : <div className="empty">No hay reservas sin terminar pendientes de recordar.</div>}</div>
      <h3 style={{ fontSize: '1.5rem', margin: '26px 0 10px' }}>Seguimiento mensual · volver a agendar</h3>
      <div className="list">{G.seguimientos.length ? G.seguimientos.map((x) => <Tarjeta key={x.id} x={x} tipo="seguimiento" onMarcar={marcar('seguimiento', x.id)} />) : <div className="empty">Nadie cumple aún el plazo de seguimiento. Aparecerán aquí las clientas con sesión confirmada o realizada que aceptaron recordatorios.</div>}</div>

      <div className="cfg" style={{ marginTop: 26 }}>
        <div className="card">
          <h3>Reglas del agente</h3>
          <label className="sw" style={{ marginTop: 12 }}><input type="checkbox" checked={f.activo} onChange={set('activo')} /> Agente activo (envíos automáticos por correo)</label>
          <div className="grid2">
            <div><label>Considerar abandonada tras (horas)</label><input type="number" min="1" value={f.horasAbandono} onChange={set('horasAbandono')} /></div>
            <div><label>Máximo de recordatorios</label><input type="number" min="0" max="5" value={f.maxRecordatorios} onChange={set('maxRecordatorios')} /></div>
          </div>
          <div className="grid2">
            <div><label>Horas entre recordatorios</label><input type="number" min="1" value={f.horasEntreRecordatorios} onChange={set('horasEntreRecordatorios')} /></div>
            <div><label>Seguimiento cada (días)</label><input type="number" min="7" value={f.diasSeguimiento} onChange={set('diasSeguimiento')} /></div>
          </div>
          <label>Dirección del sitio (para el enlace del mensaje)</label><input placeholder="https://ithamar.cl" value={f.urlSitio} onChange={set('urlSitio')} />
        </div>
        <div className="card">
          <h3>Mensajes</h3><p className="hint">Puedes usar {'{nombre}'}, {'{servicio}'} y {'{link}'}.</p>
          <label>Reserva sin terminar · asunto del correo</label><input value={f.asuntoAbandono} onChange={set('asuntoAbandono')} />
          <label>Reserva sin terminar · mensaje</label><textarea rows="4" value={f.plantillaAbandono} onChange={set('plantillaAbandono')} />
          <label>Seguimiento mensual · asunto del correo</label><input value={f.asuntoSeguimiento} onChange={set('asuntoSeguimiento')} />
          <label>Seguimiento mensual · mensaje</label><textarea rows="4" value={f.plantillaSeguimiento} onChange={set('plantillaSeguimiento')} />
        </div>
        <div className="card">
          <h3>Correo de envío</h3><p className="hint">Se activa cuando exista el correo de empresa (por ejemplo contacto@ithamar.cl). Usa los datos SMTP que te entrega Google Workspace o Zoho.</p>
          <div className="grid2">
            <div><label>Servidor SMTP</label><input placeholder="smtp.zoho.com" value={f.smtp.host} onChange={setS('host')} /></div>
            <div><label>Puerto</label><input type="number" placeholder="465" value={f.smtp.port} onChange={setS('port')} /></div>
          </div>
          <label>Usuario</label><input placeholder="contacto@ithamar.cl" autoComplete="off" value={f.smtp.usuario} onChange={setS('usuario')} />
          <label>Clave de aplicación</label><input type="password" autoComplete="new-password" value={f.smtp.clave} onChange={setS('clave')} />
          <label>Remitente</label><input placeholder="ITHAMAR <contacto@ithamar.cl>" value={f.smtp.remitente} onChange={setS('remitente')} />
          <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}><button className="btn ghost sm" onClick={probar}>Enviar correo de prueba</button></div>
        </div>
      </div>
      <div style={{ marginTop: 16 }}><button className="btn" onClick={guardar}>Guardar configuración del agente</button></div>
      <div className="card" style={{ marginTop: 18 }}>
        <h3 style={{ fontSize: '1.4rem' }}>Historial de envíos</h3>
        <div className="feed">{G.envios.length ? G.envios.map((x, i) => <div key={i}><small>{fmtT(x.fecha)}</small><span>{x.tipo === 'abandono' ? 'Reserva sin terminar' : 'Seguimiento mensual'} · {x.canal} · {x.a} · <small>{x.estado}</small></span></div>) : <p className="hint">Aún no hay envíos.</p>}</div>
      </div>
    </section>
  );
}
