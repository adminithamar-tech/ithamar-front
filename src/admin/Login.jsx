import { useState } from 'react';
import { useAdmin } from './AdminApp.jsx';

export default function Login({ onEntrar }) {
  const { llamar } = useAdmin();
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [ver, setVer] = useState(false);
  const [msg, setMsg] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault(); setMsg(''); setEnviando(true);
    try {
      const r = await llamar('/api/admin/login', { method: 'POST', body: { usuario: usuario.trim(), clave } });
      setClave(''); onEntrar(r.debeCambiar);
    } catch (x) { setMsg(x.message); }
    finally { setEnviando(false); }
  };

  return (
    <section className="login">
      <div className="login-art" aria-hidden="true">
        <img src="/img/lydda.webp" alt="" />
        <p>“Un espacio dedicado al amor, la calma y el equilibrio.”</p>
      </div>
      <div className="login-side">
        <form className="card" onSubmit={enviar} autoComplete="on">
          <img className="logo" src="/img/logo.png" alt="ITHAMAR" />
          <span className="eyebrow-a">Acceso privado</span>
          <h2>Panel de administración</h2>
          <label htmlFor="lUser">Usuario</label>
          <input id="lUser" value={usuario} onChange={(e) => setUsuario(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck="false" required maxLength={60} />
          <label htmlFor="lClave">Clave</label>
          <div className="pw">
            <input id="lClave" type={ver ? 'text' : 'password'} value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="current-password" required maxLength={200} />
            <button type="button" onClick={() => setVer((v) => !v)} aria-label={ver ? 'Ocultar clave' : 'Mostrar clave'}>{ver ? 'Ocultar' : 'Ver'}</button>
          </div>
          <button className="btn full" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar al panel'}</button>
          <p className="msg" role="status">{msg}</p>
          <a className="back" href="/">← Volver al sitio</a>
        </form>
        <p className="secure">🔒 Conexión privada · Se bloquea tras 5 intentos fallidos</p>
        <a className="rids-a" href="https://www.rids.cl" target="_blank" rel="noopener"><img src="/img/rids.png" alt="" width="20" height="20" /> Plataforma creada por <b>RiDs</b></a>
      </div>
    </section>
  );
}
