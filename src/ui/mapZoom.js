// Harita yakınlaştırma: tekerlek, iki parmakla sıkıştırma, sürükleme, çift dokunma, +/− düğmeleri.
// Görünüm SVG viewBox'ı ile tutulur; en-boy oranı hep taban görünümle aynıdır.

export function clampView(v, base, maxZoom) {
  const w = Math.min(base.w, Math.max(base.w / maxZoom, v.w));
  const h = (w * base.h) / base.w;
  const x = Math.min(base.x + base.w - w, Math.max(base.x, v.x));
  const y = Math.min(base.y + base.h - h, Math.max(base.y, v.y));
  return { x, y, w, h };
}

/** (fx, fy) 0..1 arası, görünüm içindeki odak noktası; f > 1 yakınlaştırır */
export function zoomAt(v, f, fx, fy, base, maxZoom) {
  const mx = v.x + fx * v.w;
  const my = v.y + fy * v.h;
  const w = Math.min(base.w, Math.max(base.w / maxZoom, v.w / f));
  const h = (w * base.h) / base.w;
  return clampView({ x: mx - fx * w, y: my - fy * h, w, h }, base, maxZoom);
}

export function attachMapZoom(svg, { base, view, maxZoom = 5, scroller, onChange }) {
  let v = clampView(view || base, base, maxZoom);
  let anim = 0;
  const pts = new Map();
  let moved = 0;
  let suppressClick = false;
  let lastTap = { t: 0, x: 0, y: 0 };

  const apply = (nv) => {
    v = nv;
    svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
    onChange(v);
  };
  const rel = (cx, cy) => {
    const r = svg.getBoundingClientRect();
    return [(cx - r.left) / r.width, (cy - r.top) / r.height, r.width];
  };
  const atMin = () => v.w >= base.w - 0.5;

  const animateTo = (target) => {
    cancelAnimationFrame(anim);
    const from = v;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 220);
      const e = 1 - Math.pow(1 - k, 3);
      apply({
        x: from.x + (target.x - from.x) * e,
        y: from.y + (target.y - from.y) * e,
        w: from.w + (target.w - from.w) * e,
        h: from.h + (target.h - from.h) * e,
      });
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  };

  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    const [fx, fy] = rel(e.clientX, e.clientY);
    apply(zoomAt(v, Math.exp(-e.deltaY * 0.0015), fx, fy, base, maxZoom));
  }, { passive: false });

  const onMove = (e) => {
    if (!pts.has(e.pointerId)) return;
    const prev = [...pts.values()];
    const p0 = pts.get(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const now = [...pts.values()];
    const r = svg.getBoundingClientRect();
    const unit = v.w / r.width; // ekran pikseli -> harita birimi
    if (now.length === 1) {
      const dx = e.clientX - p0.x;
      const dy = e.clientY - p0.y;
      moved += Math.abs(dx) + Math.abs(dy);
      if (atMin() && e.pointerType !== 'mouse') {
        // Uzaktayken tek parmak sayfayı kaydırır
        if (scroller) scroller.scrollTop -= dy;
        return;
      }
      apply(clampView({ ...v, x: v.x - dx * unit, y: v.y - dy * unit }, base, maxZoom));
    } else if (now.length >= 2) {
      const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      const d0 = d(prev[0], prev[1]);
      const d1 = d(now[0], now[1]);
      const m0 = mid(prev[0], prev[1]);
      const m1 = mid(now[0], now[1]);
      moved += 20;
      let nv = clampView({ ...v, x: v.x - (m1.x - m0.x) * unit, y: v.y - (m1.y - m0.y) * unit }, base, maxZoom);
      if (d0 > 0) {
        const [fx, fy] = rel(m1.x, m1.y);
        nv = zoomAt(nv, d1 / d0, fx, fy, base, maxZoom);
      }
      apply(nv);
    }
  };
  const onUp = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size) return;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    if (moved > 8) {
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 0);
      return;
    }
    if (e.type !== 'pointerup') return;
    // Çift dokunma: oraya yakınlaş
    const t = performance.now();
    if (t - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
      const [fx, fy] = rel(e.clientX, e.clientY);
      animateTo(zoomAt(v, 2, fx, fy, base, maxZoom));
      lastTap = { t: 0, x: 0, y: 0 };
    } else lastTap = { t, x: e.clientX, y: e.clientY };
  };
  svg.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cancelAnimationFrame(anim);
    if (!pts.size) {
      moved = 0;
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  svg.addEventListener('dblclick', (e) => e.preventDefault());
  // Sürükleme bitince altındaki durak "tıklandı" sayılmasın
  svg.addEventListener('click', (e) => {
    if (suppressClick) {
      e.stopPropagation();
      e.preventDefault();
      suppressClick = false;
    }
  }, true);

  apply(v);
  return {
    zoomBy: (f) => animateTo(zoomAt(v, f, 0.5, 0.5, base, maxZoom)),
    reset: () => animateTo(base),
    view: () => v,
  };
}
