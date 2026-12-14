import { useState } from 'react';
import { useSitio } from './contexto.js';
import { api } from '../lib/api.js';

/* Contenedor común: se cierra al hacer clic fuera de la caja (Escape lo maneja Sitio). */
export function Modal({ id, abierto, clase = '', etiqueta, children }) {
  const { cerrar } = useSitio();
  return (
    <div className={'modal' + (abierto ? ' open' : '')} role="dialog" aria-modal="true" aria-labelledby={etiqueta} aria-hidden={!abierto}
      onClick={(e) => { if (e.target === e.currentTarget) cerrar(id); }}>
      <div className={'m-box ' + clase}>
        <button className="m-close" onClick={() => cerrar(id)} aria-label="Cerrar">×</button>
        {children}
      </div>
    </div>
  );
}

/* ===== Descuento de bienvenida ===== */
export function ModalPromo({ abierto }) {
  const { cfg, abrir, cerrar, abrirWA, guardarCodigo } = useSitio();
  const [d, setD] = useState({ nombre: '', correo: '', telefono: '', priv: false, mkt: false });
  const [err, setErr] = useState('');
  const [listo, setListo] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const codigo = 'BIENVENIDA' + cfg.descuento;
  const set = (k) => (e) => setD((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const suscribir = async () => {
    const nombre = d.nombre.trim(), correo = d.correo.trim();
    if (!nombre || !/^\S+@\S+\.\S+$/.test(correo)) return setErr('Ingresa tu nombre y un correo válido');
    if (!d.priv || !d.mkt) return setErr('Necesitamos ambas autorizaciones para enviarte tu descuento');
    setErr(''); setEnviando(true);
    const sub = { nombre, correo, telefono: d.telefono.trim(), aceptaPrivacidad: true, aceptaComunicaciones: true };
    try {
      const r = await api('/api/suscriptores', { method: 'POST', body: sub });
      const c = r.codigo || codigo;
      setListo({ ...sub, codigo: c }); guardarCodigo(c);
    } catch (x) { setErr(x.message); }
    finally { setEnviando(false); }
    return undefined;
  };
  const activar = () => {
    let msg = `Hola ITHAMAR 🌷 Me suscribí y quiero activar mi código ${listo.codigo}.\n\n• Nombre: ${listo.nombre}\n• Correo: ${listo.correo}`;
    if (listo.telefono) msg += `\n• WhatsApp: ${listo.telefono}`;
    abrirWA(msg);
  };

  return (
    <Modal id="mPromo" abierto={abierto} clase="promo" etiqueta="promoT">
      <div className="promo-img" aria-hidden="true" />
      {!listo ? (
        <div className="promo-bd">
          <img className="promo-logo" src="/img/logo.png" alt="ITHAMAR" />
          <span className="eyebrow">Regalo de bienvenida</span>
          <div className="big"><span>{cfg.descuento}</span><small>% dcto.</small></div>
          <h3 id="promoT">en tu primera sesión</h3>
          <p>Suscríbete y recibe tu código de bienvenida, además de novedades y momentos de autocuidado. Sin spam, prometido.</p>
          <input type="text" value={d.nombre} onChange={set('nombre')} placeholder="Tu nombre" autoComplete="given-name" maxLength={100} />
          <input type="email" value={d.correo} onChange={set('correo')} placeholder="Tu correo electrónico" autoComplete="email" maxLength={120} />
          <input type="tel" value={d.telefono} onChange={set('telefono')} placeholder="WhatsApp (opcional)" autoComplete="tel" maxLength={30} />
          <label className="chk"><input type="checkbox" checked={d.priv} onChange={set('priv')} /> <span>He leído y acepto la <button type="button" className="link" onClick={() => abrir('mPriv')}>Política de Privacidad</button>. *</span></label>
          <label className="chk"><input type="checkbox" checked={d.mkt} onChange={set('mkt')} /> <span>Acepto recibir comunicaciones y promociones de ITHAMAR. Puedo darme de baja cuando quiera. *</span></label>
          <p className="err" style={{ margin: '6px 0 0' }}>{err}</p>
          <button className="btn btn-primary" disabled={enviando} onClick={suscribir}>{enviando ? 'Enviando…' : 'Quiero mi descuento'}</button>
          <button className="skip" onClick={() => cerrar('mPromo')}>Ahora no, gracias</button>
        </div>
      ) : (
        <div className="promo-bd">
          <img className="promo-logo" src="/img/logo.png" alt="ITHAMAR" />
          <span className="eyebrow">¡Gracias por sumarte!</span>
          <h3>Este es tu código de bienvenida</h3>
          <div className="code">{listo.codigo}</div>
          <p>Para activarlo, envíanos tu suscripción por WhatsApp. Úsalo al agendar tu primera sesión.</p>
          <button className="btn btn-primary" onClick={activar}>Activar por WhatsApp</button>
          <button className="skip" onClick={() => cerrar('mPromo')}>Seguir navegando</button>
        </div>
      )}
    </Modal>
  );
}

/* ===== Política de privacidad (Ley 19.628 / 21.719) ===== */
export function ModalPrivacidad({ abierto }) {
  const { cfg, cerrar } = useSitio();
  const dato = (v, ph) => (v ? v : <span className="ph">{ph}</span>);
  return (
    <Modal id="mPriv" abierto={abierto} etiqueta="privT">
      <div className="legal">
        <span className="upd">Última actualización: noviembre 2026</span>
        <h2 id="privT">Política de Privacidad y Protección de Datos Personales</h2>
        <p>En ITHAMAR respetamos tu privacidad. Esta política explica qué datos recopilamos, para qué los usamos y cómo puedes ejercer tus derechos, conforme a la <b>Ley N° 19.628</b> sobre Protección de la Vida Privada y a la <b>Ley N° 21.719</b>, que regula la protección y el tratamiento de los datos personales en Chile.</p>

        <h3>1. Responsable del tratamiento</h3>
        <p>{dato(cfg.razonSocial, '[Razón social]')}, RUT {dato(cfg.rut, '[XX.XXX.XXX-X]')}, nombre de fantasía ITHAMAR, con domicilio en {dato(cfg.direccion, '[dirección]')}, {cfg.comuna || 'Providencia'}, Santiago. Contacto: WhatsApp {cfg.whatsappTexto} · correo {dato(cfg.correo, '[correo de contacto]')}.</p>

        <h3>2. Datos que recopilamos</h3>
        <ul>
          <li><b>Identificación y contacto:</b> nombre, teléfono, correo y, si eliges atención a domicilio, tu dirección.</li>
          <li><b>Datos de la reserva:</b> servicio, modalidad, fecha y hora.</li>
          <li><b>Antecedentes de salud (datos sensibles):</b> lesiones, cirugías recientes, embarazo u otras condiciones que decidas informarnos.</li>
        </ul>

        <h3>3. Para qué los usamos</h3>
        <ul>
          <li>Gestionar, confirmar y recordar tus reservas.</li>
          <li>Adaptar la sesión a tus necesidades y resguardar tu bienestar.</li>
          <li>Enviarte tu código de descuento, novedades y promociones, <b>solo si lo autorizas expresamente</b>.</li>
          <li>Si lo autorizas, contactarte para ayudarte a terminar una reserva que dejaste a medias (máximo 2 recordatorios) y enviarte un recordatorio mensual para volver a agendar. Puedes pedir que no te escribamos más respondiendo «BAJA» o escribiéndonos.</li>
        </ul>

        <h3>4. Base de tratamiento y datos sensibles</h3>
        <p>Tratamos tus datos con tu <b>consentimiento libre, informado, específico e inequívoco</b>, y para la ejecución del servicio que solicitas. Los antecedentes de salud son datos sensibles: solo los usamos para la atención, con tu consentimiento expreso, y no los compartimos con fines comerciales.</p>

        <h3>5. Con quién los compartimos</h3>
        <p>No vendemos ni cedemos tus datos. Las solicitudes se envían por WhatsApp (Meta Platforms), servicio que utilizamos como canal de comunicación. Solo entregaremos información a autoridades cuando la ley lo exija.</p>

        <h3>6. Cuánto tiempo los conservamos</h3>
        <p>Mientras mantengas una relación con nosotros y por el tiempo necesario para cumplir obligaciones legales. Los datos para comunicaciones comerciales se eliminan cuando retiras tu consentimiento.</p>

        <h3>7. Tus derechos</h3>
        <p>Puedes ejercer en cualquier momento, de forma gratuita, tus derechos de:</p>
        <ul>
          <li><b>Acceso:</b> saber qué datos tuyos tenemos.</li>
          <li><b>Rectificación:</b> corregir datos inexactos o incompletos.</li>
          <li><b>Supresión:</b> pedir que eliminemos tus datos.</li>
          <li><b>Oposición:</b> oponerte a un tratamiento, por ejemplo, al envío de promociones.</li>
          <li><b>Portabilidad:</b> recibir tus datos en un formato estructurado.</li>
          <li><b>Bloqueo:</b> pedir la suspensión temporal del tratamiento mientras se resuelve tu solicitud.</li>
        </ul>
        <p>También puedes <b>revocar tu consentimiento</b> cuando quieras, sin efecto retroactivo. Escríbenos por WhatsApp o al correo indicado con tu nombre y el derecho que deseas ejercer. Si no quedas conforme con nuestra respuesta, puedes recurrir a la Agencia de Protección de Datos Personales.</p>

        <h3>8. Seguridad</h3>
        <p>Aplicamos medidas razonables para proteger tu información frente a accesos no autorizados, pérdida o alteración. Tus datos se guardan cifrados en nuestra base de datos.</p>

        <h3>9. Cookies y almacenamiento</h3>
        <p>Este sitio no usa cookies de seguimiento ni herramientas de terceros. Solo guarda en tu navegador si ya viste el aviso de bienvenida. Para mejorar el servicio contamos visitas y clics de forma <b>anónima y agregada</b> (por ejemplo, cuántas personas abrieron la agenda), sin guardar datos que te identifiquen.</p>

        <h3>10. Cambios</h3>
        <p>Podemos actualizar esta política. Publicaremos la versión vigente en este sitio, indicando su fecha.</p>
        <div style={{ textAlign: 'center', marginTop: 30 }}><button className="btn btn-primary" onClick={() => cerrar('mPriv')}>Entendido</button></div>
      </div>
    </Modal>
  );
}
