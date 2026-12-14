import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router';

/* Sitio y panel se cargan por separado: cada uno trae su propia hoja de estilos.
   Entre ellos se navega con enlaces normales (recarga completa), así sus estilos no se mezclan. */
const Sitio = lazy(() => import('./sitio/Sitio.jsx'));
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

export default function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<Sitio />} />
        <Route path="/admin" element={<Navigate to="/admin/inicio" replace />} />
        <Route path="/admin/:tab" element={<AdminApp />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
