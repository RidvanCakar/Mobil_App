// Ortak biçimlendirme yardımcıları
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const tl = (n) => `${Math.round(n).toLocaleString('tr-TR')} ₺`;
export const num = (n) => Math.round(n).toLocaleString('tr-TR');
export const hex = (c) => '#' + c.toString(16).padStart(6, '0');

/** Sayıyı yumuşakça artırarak yaz (sonuç ekranı için) */
export function countUp(el, to, { from = 0, ms = 900, fmt = num, prefix = '' } = {}) {
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = prefix + fmt(from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
