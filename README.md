# ITHAMAR · Frontend

Sitio público de ITHAMAR y panel de administración (CRM) en una sola aplicación.

| Tecnología | Para qué |
|---|---|
| React 18 | Toda la interfaz: sitio y panel |
| React Router 7 | Navegación: `/` (sitio) y `/admin/...` (panel) |
| Vite 6 | Desarrollo local y compilación para publicar |
| CSS propio, sin frameworks | Todo el diseño, incluidos los gráficos SVG hechos a mano |
| Fontsource | Tipografías Cormorant Garamond y Jost incluidas en el sitio, sin depender de Google Fonts |

Los datos (servicios, precios, horarios, textos del catálogo y políticas) vienen del backend
(`ithamar-back`) en `GET /api/site`, así que todo lo que se edita en el panel se refleja en el sitio.

## Desarrollo local

Requiere Node.js 20 o superior y el backend corriendo en `http://localhost:3000`.

```bash
npm install
npm run dev        # http://localhost:5173  (panel en /admin)
```

En desarrollo, Vite redirige `/api` al backend local (ver `vite.config.js`).

## Publicar

```bash
npm run build      # genera la carpeta dist/
```

Hay dos formas de publicarlo:

1. **Mismo servicio que el backend (recomendado).** El backend sirve `dist/` si se define
   `FRONT_DIST` (ruta a esta carpeta `dist`). Deja `VITE_API_URL` vacío.
2. **Servicio aparte.** Publica `dist/` como sitio estático con *fallback* a `index.html`
   (para que `/admin/...` funcione al recargar) y compila con
   `VITE_API_URL=https://api.ithamar.cl`. En el backend agrega el dominio del sitio a
   `ALLOWED_ORIGINS`. Usa un subdominio del mismo sitio (`api.ithamar.cl`) para que la sesión
   del panel funcione.

## Estructura

```
public/img/          fotos, logo e íconos
src/App.jsx          rutas (el sitio y el panel se cargan por separado, cada uno con su CSS)
src/lib/             conexión con la API y formatos (precios, fechas)
src/sitio/           sitio público: secciones, agenda, asistente, modales y efectos
src/admin/           panel: acceso, reservas, servicios, configuración, actividad, agente…
src/styles/          sitio.css y admin.css
```

Sitio creado por [RiDs](https://www.rids.cl).
