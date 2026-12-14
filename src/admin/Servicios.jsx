import { useEffect, useState } from 'react';
import { useAdmin } from './AdminApp.jsx';
import { api, imgSrc } from '../lib/api.js';

/* Categorías y necesidades vienen del catálogo público del backend (una sola fuente). */
let catalogoCache = null;
export function useCatalogo() {
  const [c, setC] = useState(catalogoCache || { categorias: [], necesidades: [] });
  useEffect(() => {
    if (catalogoCache) return;
    api('/api/site').then((d) => { catalogoCache = { categorias: d.categorias || [], necesidades: d.necesidades || [] }; setC(catalogoCache); }).catch(() => {});
  }, []);
  return c;
}

export async function leerImagen(file) {
  if (file.size > 5e6) throw new Error('La foto debe pesar menos de 5 MB');
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(new Error('No se pudo leer el archivo')); fr.readAsDataURL(file); });
}

const opsATexto = (o) => (o || []).map((x) => [x.nombre, x.duracion || '', x.precio || '', x.pack3 || '', x.pack6 || ''].join(' | ').replace(/( \| )+$/, '')).join('\n');
const num = (v) => +String(v || '').replace(/\D/g, '') || undefined;
const textoAOps = (t) => t.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((r) => r[0])
  .map(([nombre, duracion, precio, pack3, pack6]) => ({ nombre, duracion, precio: num(precio) || 0, pack3: num(pack3), pack6: num(pack6) }));

const aForm = (s) => ({
  nombre: s.nombre || '', categoria: s.categoria, orden: s.orden ?? '', precio: s.precio ?? '', duracion: s.duracion || '', descripcion: s.descripcion || '', incluye: s.incluye || '',
  zonas: s.zonas || '', idealPara: s.idealPara || '', opciones: opsATexto(s.opciones), nota: s.nota || '', destacado: s.destacado || '', necesidades: s.necesidades || [],
  desde: !!s.desde, soloCasaMora: !!s.soloCasaMora, tipo: s.tipo === 'producto', activo: !!s.activo,
});

function TarjetaServicio({ s, cat }) {
  const { llamar, setD, toast } = useAdmin();
  const [f, setF] = useState(() => aForm(s));
  useEffect(() => setF(aForm(s)), [s]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const reemplazar = (nuevo) => setD((d) => ({ ...d, servicios: d.servicios.map((x) => (x.id === s.id ? nuevo : x)) }));

  const guardar = async () => {
    const b = { ...f, tipo: f.tipo ? 'producto' : '', opciones: textoAOps(f.opciones) };
    try { reemplazar(await llamar('/api/admin/servicios/' + s.id, { method: 'PUT', body: b })); toast('Servicio guardado y publicado'); } catch (e) { toast(e.message); }
  };
  const eliminar = async () => {
    if (!confirm(`¿Eliminar "${s.nombre}"? Si solo quieres ocultarlo, desmarca "Visible en el sitio".`)) return;
    try { await llamar('/api/admin/servicios/' + s.id, { method: 'DELETE' }); setD((d) => ({ ...d, servicios: d.servicios.filter((x) => x.id !== s.id) })); toast('Servicio eliminado'); } catch (e) { toast(e.message); }
  };
  const foto = async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    try {
      const { url } = await llamar('/api/admin/upload', { method: 'POST', body: { dataUrl: await leerImagen(file) } });
      reemplazar(await llamar('/api/admin/servicios/' + s.id, { method: 'PUT', body: { imagen: url } })); toast('Foto actualizada');
    } catch (x) { toast(x.message); }
  };
  const toggleNec = (id) => setF((x) => ({ ...x, necesidades: x.necesidades.includes(id) ? x.necesidades.filter((n) => n !== id) : [...x.necesidades, id] }));

  return (
    <div className={'svc' + (s.activo ? '' : ' off')}>
      <div className="ph"><img src={imgSrc(s.imagen)} alt="" /><label>Cambiar foto<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={foto} /></label></div>
      <div className="bd">
        <label>Nombre</label><input value={f.nombre} onChange={set('nombre')} maxLength={100} />
        <div className="grid2">
          <div><label>Categoría</label><select value={f.categoria} onChange={set('categoria')}>{cat.categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></div>
          <div><label>Orden</label><input type="number" value={f.orden} onChange={set('orden')} /></div>
        </div>
        <div className="grid2">
          <div><label>Precio (CLP)</label><input type="number" min="0" placeholder="Si tiene opciones, déjalo vacío" value={f.precio} onChange={set('precio')} /></div>
          <div><label>Duración</label><input placeholder="Ej: 60 min" value={f.duracion} onChange={set('duracion')} maxLength={40} /></div>
        </div>
        <label>Descripción</label><textarea rows="3" value={f.descripcion} onChange={set('descripcion')} maxLength={900} />
        <label>Incluye</label><input placeholder="Ej: Sauna Recovery, piedras calientes y aromaterapia" value={f.incluye} onChange={set('incluye')} maxLength={200} />
        <details className="more"><summary>Más detalles: zonas, opciones, packs, recomendaciones</summary>
          <label>Zonas</label><textarea rows="2" value={f.zonas} onChange={set('zonas')} maxLength={400} />
          <label>Ideal para</label><textarea rows="2" value={f.idealPara} onChange={set('idealPara')} maxLength={500} />
          <label>Opciones y packs <small>(una por línea: nombre | duración | precio | pack 3 | pack 6)</small></label>
          <textarea rows="4" placeholder="1 zona | 60 min | 35000 | 99000 | 192000" value={f.opciones} onChange={set('opciones')} />
          <label>Nota o contraindicaciones</label><textarea rows="2" value={f.nota} onChange={set('nota')} maxLength={900} />
          <label>Etiqueta destacada</label><input placeholder="Ej: Firma de la casa" value={f.destacado} onChange={set('destacado')} maxLength={40} />
          <label>Se recomienda cuando la persona elige…</label>
          <div className="days">{cat.necesidades.map((n) => <label key={n.id}><input type="checkbox" checked={f.necesidades.includes(n.id)} onChange={() => toggleNec(n.id)} /> {n.titulo}</label>)}</div>
          <label className="sw"><input type="checkbox" checked={f.desde} onChange={set('desde')} /> Mostrar precio como &quot;desde&quot;</label>
          <label className="sw"><input type="checkbox" checked={f.soloCasaMora} onChange={set('soloCasaMora')} /> Solo presencial en Casa Mora</label>
          <label className="sw"><input type="checkbox" checked={f.tipo} onChange={set('tipo')} /> Es un producto (se pide por WhatsApp, no se agenda)</label>
        </details>
        <label className="sw"><input type="checkbox" checked={f.activo} onChange={set('activo')} /> Visible en el sitio</label>
        <div className="foot"><button className="btn danger sm" onClick={eliminar}>Eliminar</button><button className="btn sm" onClick={guardar}>Guardar</button></div>
      </div>
    </div>
  );
}

export default function Servicios() {
  const { D, setD, llamar, toast } = useAdmin();
  const cat = useCatalogo();
  const [filtro, setFiltro] = useState('todas');
  const lista = [...D.servicios].sort((a, b) => a.orden - b.orden).filter((s) => filtro === 'todas' || s.categoria === filtro);
  const agregar = async () => {
    const n = prompt('Nombre del nuevo servicio:'); if (!n) return;
    try {
      const s = await llamar('/api/admin/servicios', { method: 'POST', body: { nombre: n, activo: false, categoria: filtro !== 'todas' ? filtro : 'masajes' } });
      setD((d) => ({ ...d, servicios: [...d.servicios, s] })); toast('Servicio creado (oculto hasta que lo actives)');
    } catch (e) { toast(e.message); }
  };
  return (
    <section>
      <div className="sec-h"><h2>Servicios</h2><button className="btn sm" onClick={agregar}>+ Agregar servicio</button></div>
      <p className="hint" style={{ margin: '-8px 0 16px', color: 'var(--tenue)', fontSize: '.85rem' }}>Los cambios se publican en el sitio al presionar <b>Guardar</b>. Si dejas el precio vacío, no se muestra.</p>
      <div className="svcs">
        <div className="filters" style={{ gridColumn: '1/-1' }}>
          {[['todas', 'Todas'], ...cat.categorias.map((c) => [c.id, c.nombre])].map(([k, v]) => <button key={k} className={'chip' + (k === filtro ? ' on' : '')} onClick={() => setFiltro(k)}>{v}</button>)}
        </div>
        {lista.map((s) => <TarjetaServicio key={s.id} s={s} cat={cat} />)}
      </div>
    </section>
  );
}
