import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Navigate, useParams } from 'react-router';
import '../styles/admin.css';
import { api } from '../lib/api.js';
import Login from './Login.jsx';
import { Inicio, Reservas, NuevaReserva } from './Reservas.jsx';
import Servicios from './Servicios.jsx';
import { Configuracion, Seguridad } from './Configuracion.jsx';
import Actividad from './Actividad.jsx';
import Agente from './Agente.jsx';
import { Suscriptores, GiftCards } from './Listas.jsx';

const AdminCtx = createContext(null);
export const useAdmin = () => useContext(AdminCtx);

const TABS = [['inicio', 'Inicio'], ['actividad', 'Actividad'], ['agente', 'Agente'], ['reservas', 'Reservas'], ['servicios', 'Servicios'], ['suscriptores', 'Suscriptores'], ['gift', 'Gift cards'], ['config', 'Configuración'], ['seguridad', 'Seguridad']];
const PAGINAS = { inicio: Inicio, actividad: Actividad, agente: Agente, reservas: Reservas, servicios: Servicios, suscriptores: Suscriptores, gift: GiftCards, config: Configuracion, seguridad: Seguridad };

export default function AdminApp() {
  const { tab } = useParams();
  const [sesion, setSesion] = useState('revisando'); // revisando | fuera | dentro
  const [debeCambiar, setDebeCambiar] = useState(false);
  const [D, setD] = useState(null);
  const [toastTxt, setToastTxt] = useState('');
  const [nueva, setNueva] = useState(false);
  const tt = useRef(null);

  useEffect(() => {
    document.title = 'Panel ITHAMAR';
    let m = document.querySelector('meta[name=robots]');
    if (!m) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m); }
    m.content = 'noindex,nofollow';
  }, []);

  const toast = useCallback((t) => { setToastTxt(t); clearTimeout(tt.current); tt.current = setTimeout(() => setToastTxt(''), 2200); }, []);

  /* Llamadas al backend: si la sesión expiró, vuelve al acceso. */
  const llamar = useCallback(async (ruta, opciones) => {
    try { return await api(ruta, opciones); }
    catch (e) { if (e.status === 401 && !ruta.endsWith('/login')) setSesion('fuera'); throw e; }
  }, []);

  const recargar = useCallback(async () => { setD(await llamar('/api/admin/data')); }, [llamar]);
  const entrar = useCallback(async (cambiar) => { setDebeCambiar(!!cambiar); setSesion('dentro'); await recargar().catch((e) => toast(e.message)); }, [recargar, toast]);

  useEffect(() => {
    api('/api/admin/me').then((r) => entrar(r.debeCambiar)).catch(() => setSesion('fuera'));
  }, [entrar]);

  const salir = async () => { await llamar('/api/admin/logout', { method: 'POST' }).catch(() => {}); setD(null); setSesion('fuera'); };

  const ctx = useMemo(() => ({ D, setD, recargar, llamar, toast, abrirNueva: () => setNueva(true), setDebeCambiar }), [D, recargar, llamar, toast]);

  if (!PAGINAS[tab]) return <Navigate to="/admin/inicio" replace />;
  if (sesion === 'revisando') return <div className="line" />;
  if (sesion === 'fuera') return <AdminCtx.Provider value={ctx}><div className="line" /><Login onEntrar={entrar} /></AdminCtx.Provider>;

  const Pagina = PAGINAS[tab];
  return (
    <AdminCtx.Provider value={ctx}>
      <div className="line" />
      <header>
        <div className="hbar">
          <img src="/img/logo.png" alt="ITHAMAR" />
          <div style={{ display: 'flex', gap: 8 }}><a className="btn ghost sm" href="/" target="_blank" rel="noopener">Ver sitio</a><button className="btn ghost sm" onClick={salir}>Salir</button></div>
        </div>
        <nav className="tabs">
          {TABS.map(([k, t]) => <NavLink key={k} to={'/admin/' + k} className={({ isActive }) => 'tab' + (isActive ? ' on' : '')} style={{ textDecoration: 'none' }} onClick={() => scrollTo(0, 0)}>{t}</NavLink>)}
        </nav>
      </header>
      <main>
        {debeCambiar && <div className="banner">Por seguridad, cambia la clave inicial en la pestaña <b>Seguridad</b>.</div>}
        {D ? <Pagina /> : <div className="empty">Cargando…</div>}
      </main>
      {nueva && D && <NuevaReserva onCerrar={() => setNueva(false)} />}
      <div className={'toast' + (toastTxt ? ' show' : '')}>{toastTxt}</div>
    </AdminCtx.Provider>
  );
}

