import { useEffect, useState } from 'react';
import { useAdmin } from './AdminApp.jsx';
import { fmtD, fmtT } from '../lib/formato.js';

const NOMBRES = { visita: 'Visitas', promo_abierta: 'Abrieron el descuento', suscripcion: 'Suscripciones', agenda_inicio: 'Comenzaron a agendar', reserva: 'Reservas enviadas', whatsapp_click: 'Clics en WhatsApp', giftcard: 'Gift cards pedidas', empresas_click: 'Cotizaciones empresas', puerta_box: 'Eligieron Box', puerta_domicilio: 'Eligieron Domicilio', puerta_regalo: 'Fueron a regalar', instagram_click: 'Clics en Instagram', privacidad_abierta: 'Leyeron la política', servicio_elegido: 'Eligieron un servicio', promo_cerrada: 'Cerraron el descuento', asistente_inicio: 'Abrieron el asistente', asistente_resultado: 'Recibieron recomendación', lead: 'Dejaron su contacto' };

function Barras({ filas }) {
  if (!filas.length) return <p className="hint">Sin datos todavía.</p>;
  const m = Math.max(1, ...filas.map((x) => x[1]));
  return filas.map(([l, n]) => <div className="bar" key={l}><span>{l}</span><i style={{ width: Math.max(2, (n / m) * 100) + '%' }} /><span>{n}</span></div>);
}

/* Gráfico de barras en SVG, hecho a mano: visitas (lila) y reservas (ciruela) por día */
function Grafico({ serie }) {
  const W = 900, H = 180, max = Math.max(1, ...serie.map((d) => d.visita || 0)), bw = W / serie.length;
  return (
    <svg viewBox={`0 0 ${W} ${H + 22}`} style={{ width: '100%', height: 'auto' }} role="img" aria-label="Visitas y reservas por día">
      {serie.map((d, i) => {
        const hv = ((d.visita || 0) / max) * H, hr = ((d.reserva || 0) / max) * H;
        return (
          <g key={d.fecha}>
            <rect x={i * bw + bw * 0.15} y={H - hv} width={bw * 0.7} height={hv} rx="2" fill="#C9B6D9"><title>{`${d.fecha}: ${d.visita || 0} visitas, ${d.reserva || 0} reservas`}</title></rect>
            <rect x={i * bw + bw * 0.35} y={H - hr} width={bw * 0.3} height={hr} fill="#45334F" />
          </g>
        );
      })}
      <line x1="0" x2={W} y1={H} y2={H} stroke="#ddd" />
      <text x="0" y={H + 16} fontSize="12" fill="#6B5C74">{fmtD(serie[0].fecha)}</text>
      <text x={W} y={H + 16} fontSize="12" fill="#6B5C74" textAnchor="end">{fmtD(serie[serie.length - 1].fecha)}</text>
    </svg>
  );
}

export default function Actividad() {
  const { llamar, toast } = useAdmin();
  const [dias, setDias] = useState(30);
  const [S, setS] = useState(null);
  useEffect(() => { llamar('/api/admin/stats?dias=' + dias).then(setS).catch((e) => toast(e.message)); }, [dias, llamar, toast]);

  const sum = (k) => (S ? S.serie.reduce((a, d) => a + (d[k] || 0), 0) : 0);
  const acumular = (filtro, corte) => {
    const acc = {};
    S.serie.forEach((d) => Object.entries(d).forEach(([k, n]) => { if (filtro(k)) { const nm = corte(k); acc[nm] = (acc[nm] || 0) + n; } }));
    return Object.entries(acc).sort((a, b) => b[1] - a[1]).slice(0, 8);
  };
  const v = sum('visita'), r = sum('reserva');

  return (
    <section>
      <div className="sec-h"><h2>Actividad del sitio</h2>
        <div className="filters" style={{ margin: 0 }}>{[7, 30, 90].map((d) => <button key={d} className={'chip' + (dias === d ? ' on' : '')} onClick={() => setDias(d)}>{d} días</button>)}</div>
      </div>
      {!S ? <div className="empty">Cargando…</div> : (
        <>
          <div className="kpis">
            {[[S.serie.at(-1)?.visita || 0, 'Visitas hoy'], [v, `Visitas (${dias} días)`], [r, 'Reservas web'], [v ? ((r / v) * 100).toFixed(1).replace('.', ',') + ' %' : '—', 'Conversión visita → reserva'],
              [sum('whatsapp_click'), 'Clics en WhatsApp'], [sum('suscripcion'), 'Nuevas suscripciones'], [sum('giftcard'), 'Gift cards pedidas'], [sum('empresas_click'), 'Interés empresas']]
              .map(([n, l]) => <div className="kpi" key={l}><b>{n}</b><span>{l}</span></div>)}
          </div>
          <div className="card" style={{ marginBottom: 18 }}>
            <h3 style={{ fontSize: '1.4rem' }}>Visitas y reservas por día</h3>
            <div style={{ marginTop: 12 }}><Grafico serie={S.serie} /></div>
            <p className="hint" style={{ fontSize: '.78rem', color: 'var(--tenue)', marginTop: 8 }}><span style={{ color: '#9C84B5' }}>■</span> Visitas &nbsp; <span style={{ color: '#45334F' }}>■</span> Reservas</p>
          </div>
          <div className="cfg">
            <div className="card"><h3 style={{ fontSize: '1.4rem' }}>Embudo de reserva</h3><div style={{ marginTop: 12 }}>
              <Barras filas={[['Visitas', v], ['Eligieron modalidad', sum('puerta_box') + sum('puerta_domicilio')], ['Comenzaron a agendar', sum('agenda_inicio')], ['Reservas enviadas', r]]} />
            </div></div>
            <div className="card"><h3 style={{ fontSize: '1.4rem' }}>Qué les interesa</h3><div style={{ marginTop: 12 }}>
              <Barras filas={acumular((k) => /^(servicio_elegido|reserva|giftcard):/.test(k), (k) => k.split(':').slice(1).join(':'))} />
            </div></div>
            <div className="card"><h3 style={{ fontSize: '1.4rem' }}>De dónde llegan</h3><div style={{ marginTop: 12 }}>
              <Barras filas={acumular((k) => k.startsWith('visita:'), (k) => k.slice(7))} />
            </div></div>
            <div className="card"><h3 style={{ fontSize: '1.4rem' }}>Últimos movimientos en el sitio</h3><div className="feed">
              {S.actividad.length ? S.actividad.map((x, i) => <div key={i}><small>{fmtT(x.fecha)}</small><span>{NOMBRES[x.tipo] || x.tipo}{x.detalle && <> · <small>{x.detalle}</small></>}</span></div>) : <p className="hint">Aún no hay movimientos.</p>}
            </div></div>
            <div className="card" style={{ gridColumn: '1/-1' }}><h3 style={{ fontSize: '1.4rem' }}>Registro del panel (quién hizo qué)</h3><div className="feed">
              {S.auditoria.length ? S.auditoria.map((x, i) => <div key={i}><small>{fmtT(x.fecha)}</small><span>{x.accion}{x.detalle && <> · <small>{x.detalle}</small></>}</span></div>) : <p className="hint">Sin registros.</p>}
            </div></div>
          </div>
        </>
      )}
    </section>
  );
}
