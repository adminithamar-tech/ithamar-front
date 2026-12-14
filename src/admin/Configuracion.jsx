import { useEffect, useState } from 'react';
import { useAdmin } from './AdminApp.jsx';
import { apiUrl, imgSrc } from '../lib/api.js';
import { DN } from '../lib/formato.js';
import { leerImagen } from './Servicios.jsx';

const IMGS = [['hero', 'Portada (foto principal)'], ['box', 'Modalidad: Box'], ['domicilio', 'Modalidad: Domicilio'], ['nosotros', 'Sección Nosotros']];
const aForm = (c) => ({
  promoActiva: !!c.promoActiva, descuento: c.descuento ?? 10, horarios: [...(c.horarios || [])], sabado: (c.horariosSabado || []).join(', '), diasAtencion: c.diasAtencion || [],
  abonoPct: c.abonoPct ?? 10, recargoDomicilio: c.recargoDomicilio ?? 5000, diasAnticipacion: c.diasAnticipacion ?? 21,
  whatsapp: c.whatsapp || '', whatsappTexto: c.whatsappTexto || '', instagram: c.instagram || '', correo: c.correo || '', direccion: c.direccion || '', comuna: c.comuna || '', razonSocial: c.razonSocial || '', rut: c.rut || '',
});

export function Configuracion() {
  const { D, setD, llamar, toast } = useAdmin();
  const c = D.config;
  const [f, setF] = useState(() => aForm(c));
  const [nuevaHora, setNuevaHora] = useState('');
  const [testi, setTesti] = useState(() => structuredClone(c.testimonios || []));
  useEffect(() => { setF(aForm(c)); setTesti(structuredClone(c.testimonios || [])); }, [c]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const guardarConfig = async (body, msg) => {
    try { const r = await llamar('/api/admin/config', { method: 'PUT', body }); setD((d) => ({ ...d, config: r.config })); toast(msg); } catch (e) { toast(e.message); }
  };

  const guardar = () => {
    const { sabado, ...resto } = f;
    guardarConfig({ ...resto, horariosSabado: sabado.split(',').map((x) => x.trim()).filter(Boolean) }, 'Configuración guardada y publicada');
  };
  const agregarHora = () => { if (nuevaHora && !f.horarios.includes(nuevaHora)) setF((x) => ({ ...x, horarios: [...x.horarios, nuevaHora].sort() })); setNuevaHora(''); };
  const toggleDia = (d) => setF((x) => ({ ...x, diasAtencion: x.diasAtencion.includes(d) ? x.diasAtencion.filter((y) => y !== d) : [...x.diasAtencion, d] }));
  const cambiarImagen = (k) => async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    try {
      const { url } = await llamar('/api/admin/upload', { method: 'POST', body: { dataUrl: await leerImagen(file) } });
      await guardarConfig({ imagenes: { ...(c.imagenes || {}), [k]: url } }, 'Imagen actualizada en el sitio');
    } catch (x) { toast(x.message); }
  };
  const setT = (i, k, v) => setTesti((t) => t.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  return (
    <section>
      <div className="sec-h"><h2>Configuración</h2><button className="btn" onClick={guardar}>Guardar cambios</button></div>
      <div className="cfg">
        <div className="card">
          <h3>Descuento de bienvenida</h3><p className="hint">Ventana que aparece al entrar al sitio.</p>
          <label className="sw" style={{ marginTop: 14 }}><input type="checkbox" checked={f.promoActiva} onChange={set('promoActiva')} /> Mostrar ventana de descuento</label>
          <label>Porcentaje de descuento (%)</label><input type="number" min="0" max="90" value={f.descuento} onChange={set('descuento')} />
          <p className="hint" style={{ marginTop: 6 }}>Código que reciben: <b>BIENVENIDA{f.descuento || 0}</b></p>
        </div>
        <div className="card">
          <h3>Horarios de atención</h3><p className="hint">Horas de inicio que los clientes pueden elegir de lunes a viernes.</p>
          <div className="hrs">{f.horarios.map((h, i) => <span className="hr" key={h}>{h}<button title="Quitar" onClick={() => setF((x) => ({ ...x, horarios: x.horarios.filter((_, j) => j !== i) }))}>×</button></span>)}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><input type="time" value={nuevaHora} onChange={(e) => setNuevaHora(e.target.value)} style={{ maxWidth: 150 }} /><button className="btn ghost sm" onClick={agregarHora}>Agregar hora</button></div>
          <label>Horarios del sábado (separados por coma)</label><input value={f.sabado} onChange={set('sabado')} placeholder="09:00, 10:00, 11:00, 12:00, 13:00" />
          <label>Días de atención</label>
          <div className="days">{[1, 2, 3, 4, 5, 6, 0].map((d) => <label key={d}><input type="checkbox" checked={f.diasAtencion.includes(d)} onChange={() => toggleDia(d)} /> {DN[d]}</label>)}</div>
          <div className="grid2">
            <div><label>Abono para confirmar (%)</label><input type="number" min="0" max="100" value={f.abonoPct} onChange={set('abonoPct')} /></div>
            <div><label>Traslado domicilio desde ($)</label><input type="number" min="0" step="500" value={f.recargoDomicilio} onChange={set('recargoDomicilio')} /></div>
          </div>
          <label>Días disponibles para reservar hacia adelante</label><input type="number" min="1" max="60" value={f.diasAnticipacion} onChange={set('diasAnticipacion')} />
        </div>
        <div className="card">
          <h3>Contacto</h3>
          <label>WhatsApp (solo números, con 56)</label><input inputMode="numeric" value={f.whatsapp} onChange={set('whatsapp')} maxLength={20} />
          <label>WhatsApp como se muestra</label><input placeholder="+56 9 4906 4818" value={f.whatsappTexto} onChange={set('whatsappTexto')} maxLength={200} />
          <label>Instagram</label><input placeholder="ithamar.cl" value={f.instagram} onChange={set('instagram')} maxLength={200} />
          <label>Correo</label><input type="email" value={f.correo} onChange={set('correo')} maxLength={200} />
          <div className="grid2">
            <div><label>Dirección del box</label><input value={f.direccion} onChange={set('direccion')} maxLength={200} /></div>
            <div><label>Comuna</label><input value={f.comuna} onChange={set('comuna')} maxLength={200} /></div>
          </div>
        </div>
        <div className="card">
          <h3>Datos legales</h3><p className="hint">Se muestran en la Política de Privacidad (Ley 19.628 / 21.719).</p>
          <label>Razón social</label><input value={f.razonSocial} onChange={set('razonSocial')} maxLength={200} />
          <label>RUT</label><input placeholder="XX.XXX.XXX-X" value={f.rut} onChange={set('rut')} maxLength={200} />
        </div>
        <div className="card" style={{ gridColumn: '1/-1' }}>
          <h3>Testimonios</h3><p className="hint">Agrega reseñas reales de clientas (con su autorización). La sección aparece en el sitio cuando hay al menos una.</p>
          <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
            {testi.length ? testi.map((t, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, alignItems: 'start', background: 'var(--crema)', padding: 10, borderRadius: 12 }}>
                <input placeholder="Nombre (ej: Camila R.)" value={t.nombre} onChange={(e) => setT(i, 'nombre', e.target.value)} maxLength={60} />
                <input placeholder="Servicio (opcional)" value={t.servicio} onChange={(e) => setT(i, 'servicio', e.target.value)} maxLength={80} />
                <button className="btn danger sm" onClick={() => setTesti((x) => x.filter((_, j) => j !== i))}>Quitar</button>
                <textarea rows="2" placeholder="Lo que dijo" style={{ gridColumn: '1/-1' }} value={t.texto} onChange={(e) => setT(i, 'texto', e.target.value)} maxLength={500} />
              </div>
            )) : <p className="hint">Aún no hay testimonios.</p>}
          </div>
          <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => setTesti((t) => [...t, { nombre: '', servicio: '', texto: '' }])}>+ Agregar testimonio</button>{' '}
          <button className="btn sm" style={{ marginTop: 10 }} onClick={() => guardarConfig({ testimonios: testi }, 'Testimonios publicados')}>Guardar testimonios</button>
        </div>
        <div className="card" style={{ gridColumn: '1/-1' }}>
          <h3>Imágenes del sitio</h3><p className="hint">Cambia la foto de portada y de las secciones principales. Usa fotos horizontales o verticales de buena calidad (JPG, PNG o WEBP, máx. 5 MB).</p>
          <div className="imgs">
            {IMGS.map(([k, l]) => (
              <figure key={k}><img src={imgSrc(c.imagenes?.[k] || 'img/L31-2.jpg')} alt="" />
                <figcaption><span>{l}</span><label>Cambiar<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={cambiarImagen(k)} /></label></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Seguridad() {
  const { llamar, setDebeCambiar } = useAdmin();
  const vacio = { actual: '', nuevoUsuario: '', nueva: '', repetir: '' };
  const [f, setF] = useState(vacio);
  const [msg, setMsg] = useState({ t: '', ok: false });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const enviar = async (e) => {
    e.preventDefault();
    if (f.nueva !== f.repetir) return setMsg({ t: 'Las claves nuevas no coinciden', ok: false });
    try {
      await llamar('/api/admin/password', { method: 'POST', body: { actual: f.actual, nueva: f.nueva, nuevoUsuario: f.nuevoUsuario.trim() } });
      setF(vacio); setMsg({ t: 'Clave actualizada ✓', ok: true }); setDebeCambiar(false);
    } catch (x) { setMsg({ t: x.message, ok: false }); }
    return undefined;
  };
  return (
    <section>
      <div className="sec-h"><h2>Seguridad y respaldo</h2></div>
      <div className="cfg">
        <form className="card" onSubmit={enviar}>
          <h3>Cambiar usuario y clave</h3>
          <label>Clave actual</label><input type="password" autoComplete="current-password" required value={f.actual} onChange={set('actual')} />
          <label>Nuevo usuario (opcional)</label><input autoComplete="username" autoCapitalize="none" placeholder="Déjalo vacío para mantener el actual" value={f.nuevoUsuario} onChange={set('nuevoUsuario')} maxLength={40} />
          <label>Nueva clave (mín. 8 caracteres)</label><input type="password" autoComplete="new-password" minLength={8} required value={f.nueva} onChange={set('nueva')} />
          <label>Repetir nueva clave</label><input type="password" autoComplete="new-password" required value={f.repetir} onChange={set('repetir')} />
          <button className="btn full">Guardar nueva clave</button><p className={'msg' + (msg.ok ? ' ok' : '')}>{msg.t}</p>
        </form>
        <div className="card">
          <h3>Respaldo</h3>
          <p className="hint" style={{ margin: '8px 0 14px' }}>Descarga una copia de servicios, reservas, suscriptores y configuración. Guárdala en un lugar seguro: contiene datos personales.</p>
          <a className="btn" href={apiUrl('/api/admin/backup')}>Descargar respaldo</a>
          <h3 style={{ marginTop: 24 }}>Datos personales</h3>
          <p className="hint" style={{ marginTop: 8 }}>Si una persona pide eliminar sus datos (derecho de supresión), bórrala desde Reservas o Suscriptores con el botón <b>Eliminar</b>.</p>
        </div>
      </div>
    </section>
  );
}
