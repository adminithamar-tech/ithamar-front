import { useEffect, useRef } from 'react';

/* Aparición suave de los bloques .reveal al entrar en pantalla. Se vuelve a revisar cuando cambia `dep` (p. ej. al cargar datos). */
export function useReveal(dep) {
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { threshold: 0.12 });
    document.querySelectorAll('.reveal:not(.in)').forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); else io.observe(el);
    });
    const t = setTimeout(() => document.querySelectorAll('.reveal:not(.in)').forEach((el) => { if (el.getBoundingClientRect().top < innerHeight * 1.2) el.classList.add('in'); }), 1500);
    return () => { io.disconnect(); clearTimeout(t); };
  }, [dep]);
}

/* Fondo vivo: colores en movimiento + luz que sigue al mouse */
export function FondoVivo() {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv || !cv.getContext) return undefined;
    const ctx = cv.getContext('2d');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W, H; const S = 0.5; // orbes a media resolución (son difusos: más liviano)
    const P = [[183, 154, 200], [214, 185, 207], [154, 168, 142], [232, 211, 204], [156, 132, 181], [201, 214, 190], [240, 214, 196]];
    const orbs = [...Array(7)].map((_, i) => ({ x: Math.random(), y: Math.random(), r: 0.28 + Math.random() * 0.22, d: 0.25 + i * 0.12, c: i % P.length, ph: Math.random() * 6.28, sp: 0.00006 + Math.random() * 0.00008 }));
    let mx = 0, my = 0, tx = 0, ty = 0, lmx = 0.6, lmy = 0.35, ltx = 0.6, lty = 0.35, lOn = 0.55, lT = 0.55, raf = 0;
    const onMove = (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; ltx = e.clientX / innerWidth; lty = e.clientY / innerHeight; lT = 1; };
    const onLeave = () => { lT = 0.45; };
    const onOri = (e) => { if (e.gamma != null) { tx = Math.max(-0.5, Math.min(0.5, e.gamma / 60)); ty = Math.max(-0.5, Math.min(0.5, (e.beta - 40) / 80)); } };
    const size = () => { W = cv.width = Math.round(innerWidth * S); H = cv.height = Math.round(innerHeight * S); };
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    function frame(t) {
      mx += (tx - mx) * 0.04; my += (ty - my) * 0.04; lmx += (ltx - lmx) * 0.12; lmy += (lty - lmy) * 0.12; lOn += (lT - lOn) * 0.05;
      ctx.clearRect(0, 0, W, H);
      const sy = scrollY * 0.00012;
      ctx.globalCompositeOperation = 'source-over';
      for (const o of orbs) {
        const k = (Math.sin(t * o.sp * 3 + o.ph) + 1) / 2, col = mix(P[o.c], P[(o.c + 2) % P.length], k);
        const x = (o.x + Math.sin(t * o.sp + o.ph) * 0.12 - mx * o.d * 0.35) * W;
        const y = ((((o.y + Math.cos(t * o.sp * 1.3 + o.ph) * 0.1 - my * o.d * 0.35 - sy * o.d) % 1.2) + 1.2) % 1.2) * H - H * 0.1;
        const R = o.r * Math.max(W, H) * (1 + 0.08 * Math.sin(t * 0.0004 + o.ph));
        const g = ctx.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, `rgba(${col},.55)`); g.addColorStop(0.55, `rgba(${col},.18)`); g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.283); ctx.fill();
      }
      const lx = lmx * W, ly = lmy * H, LR = Math.max(W, H) * 0.32;
      ctx.globalCompositeOperation = 'screen';
      const g1 = ctx.createRadialGradient(lx, ly, 0, lx, ly, LR);
      g1.addColorStop(0, `rgba(255,250,240,${0.85 * lOn})`); g1.addColorStop(0.35, `rgba(236,222,246,${0.5 * lOn})`); g1.addColorStop(1, 'rgba(236,222,246,0)');
      ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      if (!reduce) raf = requestAnimationFrame(frame);
    }
    const onVis = () => { if (document.hidden) cancelAnimationFrame(raf); else if (!reduce) raf = requestAnimationFrame(frame); };
    size();
    addEventListener('resize', size);
    addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    addEventListener('deviceorientation', onOri, { passive: true });
    document.addEventListener('visibilitychange', onVis);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', size); removeEventListener('pointermove', onMove); removeEventListener('deviceorientation', onOri);
      document.removeEventListener('pointerleave', onLeave); document.removeEventListener('visibilitychange', onVis);
    };
  }, []);
  return <canvas id="bg3d" ref={ref} aria-hidden="true" />;
}
