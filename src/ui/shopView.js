// Mağaza: piyano görünümü, sahne ışığı ve tek kullanımlık afiş.
import { getCareer, setCareer, onCareer } from '../app/careerState.js';
import { PIANO_SKINS, STAGE_LIGHTS, POSTERS, itemById } from '../career/shop.js';
import { canBuy, buy, equip, meetsLevel } from '../career/career.js';
import { LEVELS } from '../career/config.js';
import { tl, esc, hex } from './format.js';

let root = null;

function skinPreview(t) {
  // Üç küçük karo ve arka plan: ürünün oyunda nasıl görüneceği
  return `
    <div class="pv" style="background:linear-gradient(${hex(t.bgTop)},${hex(t.bgBottom)})">
      ${[0, 1, 2].map((i) => `<i style="background:${i === 1 ? hex(t.accent) : hex(t.tile)};border-color:${hex(t.stroke)};margin-top:${[14, 4, 22][i]}px"></i>`).join('')}
    </div>`;
}

function lightPreview(l) {
  const c = l.colors.map(hex);
  const beams = c
    .slice(0, 3)
    .map((col, i) => `<b style="background:linear-gradient(${col}cc, transparent);transform:rotate(${(i - (Math.min(3, c.length) - 1) / 2) * 22}deg)"></b>`)
    .join('');
  return `<div class="pv pv-light">${beams}${l.fireworks ? '<em>✦</em>' : ''}</div>`;
}

function posterPreview(p) {
  return `<div class="pv pv-poster"><span>+%${Math.round(p.boost * 100)}</span><small>bilet</small></div>`;
}

function action(c, kind, item) {
  const owned = kind !== 'poster' && c.owned[kind].includes(item.id);
  if (owned) {
    if (c.equipped[kind] === item.id) return `<span class="sh-tag on">Kullanılıyor</span>`;
    return `<button class="sh-btn ghost" data-act="equip" data-kind="${kind}" data-id="${item.id}">Kullan</button>`;
  }
  if (kind === 'poster' && c.poster === item.id) return `<span class="sh-tag on">Sonraki konserde</span>`;
  if (!meetsLevel(c, item.minLevel)) {
    const l = LEVELS.find((x) => x.id === item.minLevel);
    return `<span class="sh-tag lock">🔒 ${esc(l.name)}</span>`;
  }
  const chk = canBuy(c, kind, item.id);
  return `<button class="sh-btn ${chk.ok ? '' : 'disabled'}" data-act="buy" data-kind="${kind}" data-id="${item.id}" ${chk.ok ? '' : 'aria-disabled="true"'}>${tl(item.price)}</button>`;
}

function card(c, kind, item, preview) {
  return `
    <div class="sh-card ${kind !== 'poster' && c.equipped[kind] === item.id ? 'equipped' : ''}">
      ${preview}
      <div class="sh-info">
        <b>${esc(item.name)}</b>
        <span>${esc(item.desc)}</span>
      </div>
      <div class="sh-act">${action(c, kind, item)}</div>
    </div>`;
}

function render() {
  if (!root) return;
  const c = getCareer();
  const activePoster = c.poster ? itemById('poster', c.poster) : null;
  root.innerHTML = `
    <div class="shop-head">
      <div><span class="muted">Bakiye</span><b>${tl(c.money)}</b></div>
      <p>Konserlerden kazandığın bilet geliriyle sahneni kişiselleştir. Ürünler oyunu kolaylaştırmaz, sadece görünüşü ve hissi değiştirir.</p>
    </div>
    <div class="section-head"><h2>PİYANO GÖRÜNÜMÜ</h2><span class="muted">Karoların rengi ve dokusu</span></div>
    <div class="sh-list">${PIANO_SKINS.map((s) => card(c, 'skin', s, skinPreview(s.theme))).join('')}</div>
    <div class="section-head"><h2>SAHNE IŞIĞI</h2><span class="muted">Turne konserlerinde</span></div>
    <div class="sh-list">${STAGE_LIGHTS.map((l) => card(c, 'light', l, lightPreview(l.light))).join('')}</div>
    <div class="section-head"><h2>TANITIM</h2><span class="muted">${activePoster ? `Aktif: ${esc(activePoster.name)}` : 'Tek kullanımlık, kazandığın konserde harcanır'}</span></div>
    <div class="sh-list">${POSTERS.map((p) => card(c, 'poster', p, posterPreview(p))).join('')}</div>`;
  root.querySelectorAll('[data-act]').forEach((b) =>
    b.addEventListener('click', () => {
      const { act, kind, id } = b.dataset;
      const cur = getCareer();
      if (act === 'equip') setCareer(equip(cur, kind, id));
      else {
        const r = buy(cur, kind, id);
        if (r.ok) {
          setCareer(r.career);
          toast(kind === 'poster' ? 'Afiş asıldı: sonraki konserde geçerli' : 'Satın alındı ve kullanılıyor');
        } else toast(r.reason);
      }
    })
  );
}

function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 400);
  }, 1800);
}

export function mountShop(el) {
  root = el;
  render();
  onCareer(render);
}
