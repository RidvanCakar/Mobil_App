// Turne ekranı: turne seçimi, Türkiye haritası, rota, duraklar, kartpostallar ve final.
import { TOURS, tourById, mapId } from '../tour/cities.js';
import { MAP_W, MAP_H, TURKEY_PATH, CITY_XY } from '../tour/turkeyMap.js';
import { VENUES } from '../game/venues.js';
import {
  songStars,
  songResult,
  cityCleared,
  cityComplete,
  isCityUnlocked,
  unlockedCount,
  finalUnlocked,
  totals,
  recordResult,
} from '../tour/progress.js';
import { loadProgress as loadTourProgress, saveProgress as saveTourProgress } from '../tour/store.js';
import { load, save } from '../storage.js';
import { concertParams, songById } from '../tour/concerts.js';
import { startSession } from '../app/session.js';
import { showResult } from './results.js';
import { attachMapZoom } from './mapZoom.js';
import { toast } from './toast.js';
import { $, esc } from './dom.js';
import { T, upper, credit } from '../i18n.js';
import { setting } from '../settings.js';

const starRow = (n, max = 3) =>
  `<span class="mini-stars">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</span>`;

let tour = tourById(load('tourSel', 'turkiye'));
let CITIES = tour.cities;
let FINAL = tour.final;
const loadProgress = () => loadTourProgress(tour.id);
const saveProgress = (p) => saveTourProgress(p, tour.id);
let progress = loadProgress();
const xy = (c) => CITY_XY[mapId(c)];
let root = null;
let selected = null; // seçili durak id
let busAnimating = false;
const mapViews = {}; // turne id -> son yakınlaştırma görünümü
let zoomCtl = null;

const VENUE_ICON = { kahvehane: '☕', dugun: '💃', konservatuvar: '🎻', meydan: '🏙️', festival: '❄️', konser: '🎹' };

// ---------- Harita ----------
/** Bölge haritasında işaretler küçülür ki yakınlaşınca da aynı boyda görünsünler */
function mapScale() {
  return tour.fullMap ? 1 : Number(viewBox().split(' ')[2]) / MAP_W;
}

/** Bölge turnelerinde harita, duraklara yakınlaşır */
function viewBox() {
  if (tour.fullMap) return `0 0 ${MAP_W} ${MAP_H}`;
  const pts = CITIES.map(xy);
  const pad = 55;
  let x0 = Math.min(...pts.map((p) => p[0])) - pad;
  let x1 = Math.max(...pts.map((p) => p[0])) + pad;
  let y0 = Math.min(...pts.map((p) => p[1])) - pad - 30;
  let y1 = Math.max(...pts.map((p) => p[1])) + pad;
  // Bölge haritası daha dik çerçevelenir ki duraklar birbirine girmesin
  const ratio = 1.35;
  if ((x1 - x0) / (y1 - y0) < ratio) {
    const w = (y1 - y0) * ratio;
    const cx = (x0 + x1) / 2;
    x0 = cx - w / 2;
    x1 = cx + w / 2;
  } else {
    const h = (x1 - x0) / ratio;
    const cy = (y0 + y1) / 2;
    y0 = cy - h / 2;
    y1 = cy + h / 2;
  }
  return `${Math.round(x0)} ${Math.round(y0)} ${Math.round(x1 - x0)} ${Math.round(y1 - y0)}`;
}

function routePath() {
  return CITIES.map((c, i) => `${i ? 'L' : 'M'}${xy(c)[0]},${xy(c)[1]}`).join(' ');
}

function cityState(c, i) {
  if (!isCityUnlocked(progress, i, tour)) return 'locked';
  if (cityComplete(progress, c)) return 'complete';
  if (cityCleared(progress, c)) return 'cleared';
  return 'open';
}

function renderMap() {
  const k = mapScale();
  const shownUnlocked = Math.min(progress.seenUnlocked, unlockedCount(progress, tour));
  const pins = CITIES.map((c, i) => {
    const [x, y] = xy(c);
    const state = i < shownUnlocked ? cityState(c, i) : 'locked';
    const sel = c.id === selected ? 'sel' : '';
    return `
      <g class="pin ${state} ${sel}" data-id="${c.id}" data-i="${i}" data-x="${x}" data-y="${y}" data-lw="${Math.round(c.name.length * 17.5)}" data-anchor="${mapId(c) === 'istanbul' ? 'left' : mapId(c) === 'kastamonu' ? 'right' : 'below'}" transform="translate(${x},${y}) scale(${k})" role="button" tabindex="0" aria-label="${esc(c.name)}">
        <circle class="pin-hit" r="46"/>
        <circle class="pin-halo" r="32"/>
        <circle class="pin-dot" r="21"/>
        <circle class="pin-mini" r="9"/>
        <text class="pin-icon" y="8">${state === 'locked' ? '🔒' : state === 'complete' ? '✉' : i + 1}</text>
        ${mapId(c) === 'istanbul'
          ? `<text class="pin-label" x="-30" y="10" style="text-anchor:end">${esc(c.name)}</text>`
          : mapId(c) === 'kastamonu'
            ? `<text class="pin-label" x="30" y="10" style="text-anchor:start">${esc(c.name)}</text>`
            : `<text class="pin-label" y="56">${esc(c.name)}</text>`}
      </g>`;
  }).join('');
  const done = CITIES.slice(0, shownUnlocked).map((c) => `${xy(c)[0]},${xy(c)[1]}`).join(' ');
  const busAt = xy(CITIES[Math.max(0, shownUnlocked - 1)]);
  return `
    <svg class="tour-map" style="--k:${k}" viewBox="${viewBox()}" preserveAspectRatio="xMidYMid meet" aria-label="${T('Türkiye turne haritası')}">
      <defs>
        <linearGradient id="landGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" class="land-a"/><stop offset="1" class="land-b"/>
        </linearGradient>
      </defs>
      <path class="land" d="${TURKEY_PATH}" fill="url(#landGrad)"/>
      <path class="route" d="${routePath()}"/>
      ${shownUnlocked > 1 ? `<polyline class="route-done" points="${done}"/>` : ''}
      ${pins}
      <g id="tourBus" class="bus" data-k="${k}" transform="translate(${busAt[0]},${busAt[1] - 46 * k}) scale(${1.5 * k})">
        <rect x="-22" y="-12" width="44" height="22" rx="6"/>
        <rect class="bus-win" x="-17" y="-8" width="9" height="8" rx="1.5"/>
        <rect class="bus-win" x="-5" y="-8" width="9" height="8" rx="1.5"/>
        <rect class="bus-win" x="7" y="-8" width="9" height="8" rx="1.5"/>
        <circle class="bus-wheel" cx="-12" cy="11" r="4.5"/><circle class="bus-wheel" cx="12" cy="11" r="4.5"/>
      </g>
    </svg>`;
}

// ---------- Paneller ----------
function renderTourTabs() {
  return `
    <div class="tour-tabs" role="tablist">
      ${TOURS.map((t) => {
        const tt = totals(loadTourProgress(t.id), t);
        return `<button class="tour-tab ${t.id === tour.id ? 'active' : ''}" data-tour="${t.id}" role="tab" aria-selected="${t.id === tour.id}">
          <span>${esc(T(t.short))}</span><small>${tt.citiesCleared}/${tt.cities} ${T('durak')}</small></button>`;
      }).join('')}
    </div>`;
}

function setTour(id) {
  if (id === tour.id) return;
  tour = tourById(id);
  CITIES = tour.cities;
  FINAL = tour.final;
  save('tourSel', tour.id);
  progress = loadProgress();
  busAnimating = false;
  selected = CITIES[Math.max(0, Math.min(progress.seenUnlocked, unlockedCount(progress, tour)) - 1)].id;
  render();
}

function renderStats() {
  const t = totals(progress, tour);
  const finalDone = (songResult(progress, FINAL.id, FINAL.id)?.stars ?? 0) > 0;
  return `
    <div class="tour-stats">
      <div class="chip"><b>${t.citiesCleared}/${t.cities}</b><span>${T('Durak')}</span></div>
      <div class="chip"><b>★ ${t.stars}/${t.maxStars}</b><span>${T('Yıldız')}</span></div>
      <button class="chip chip-btn" id="openPostcards"><b>✉ ${t.postcards}/${t.cities}</b><span>${T('Kartpostal')}</span></button>
      <div class="chip ${finalDone ? 'gold-chip' : ''}"><b>${finalDone ? '🏆' : finalUnlocked(progress, tour) ? '🎟️' : '🔒'}</b><span>${T('Final')}</span></div>
    </div>`;
}

function renderCityCard(c, i) {
  const state = cityState(c, i);
  const venue = VENUES[c.venue];
  if (state === 'locked') {
    const prev = CITIES[i - 1];
    return `
      <div class="city-card locked" data-city="${c.id}">
        <div class="city-head">
          <div class="city-num">🔒</div>
          <div class="city-info"><h3>${esc(c.name)}</h3><p>${esc(T(c.region))} · ${esc(T(venue.name))}</p></div>
        </div>
        <p class="city-lock">${esc(T('{city} durağında bir konseri tamamla, otobüs buraya gelsin.', { city: prev.name }))}</p>
      </div>`;
  }
  const songs = c.songs
    .map((sid) => {
      const s = songById(sid);
      const r = songResult(progress, c.id, sid);
      return `
        <button class="tour-song" data-city="${c.id}" data-song="${sid}">
          <div class="ts-info">
            <span class="ts-title">${esc(s.title)}</span>
            <span class="ts-meta">${esc(credit(s.composer))}${r ? ` · ${T("Salonun %{p}'i kaldı", { p: r.attendancePct })}` : ''}</span>
          </div>
          ${starRow(r?.stars ?? 0)}
          <span class="play sm" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg></span>
        </button>`;
    })
    .join('');
  return `
    <div class="city-card ${state} ${c.id === selected ? 'sel' : ''}" data-city="${c.id}" style="--venue:${'#' + venue.accent.toString(16).padStart(6, '0')}">
      <div class="city-head">
        <div class="city-num">${i + 1}</div>
        <div class="city-info">
          <h3>${esc(c.name)} ${state === 'complete' ? '<span class="stamp">✉</span>' : ''}</h3>
          <p>${VENUE_ICON[c.venue]} ${esc(T(venue.name))} · ${venue.crowd} ${T('kişi')} · <span class="lvl">${esc(T(c.level.label))}</span></p>
        </div>
      </div>
      <div class="tour-songs">${songs}</div>
    </div>`;
}

function renderFinal() {
  const open = finalUnlocked(progress, tour);
  const r = songResult(progress, FINAL.id, FINAL.id);
  const venue = VENUES[FINAL.venue];
  if (!open) {
    return `
      <div class="final-card locked">
        <div class="final-title">🏆 ${esc(T(FINAL.title))}</div>
        <p>${T('{n} durağın hepsinde en az bir konser tamamla, final konseri açılsın.', { n: CITIES.length })}</p>
      </div>`;
  }
  return `
    <div class="final-card open">
      <div class="final-title">🏆 ${esc(T(FINAL.title))}</div>
      <p>${T('Turnede çaldığın {n} türkü art arda, tek konserde. {p} kişilik salon dolu.', { n: FINAL.songs.length, p: venue.crowd })}</p>
      <button class="btn gold-btn final-btn" data-city="${FINAL.id}" data-song="${FINAL.id}">
        ${r ? `${T('Tekrar Çık')} ${starRow(r.stars)}` : T('Sahneye Çık')}
      </button>
    </div>`;
}

function render() {
  if (!root) return;
  root.innerHTML = `
    ${renderTourTabs()}
    ${renderStats()}
    <div class="map-wrap">${renderMap()}
      <div class="map-zoom" role="group" aria-label="${T('Harita yakınlaştırma')}">
        <button type="button" data-zoom="in" aria-label="${T('Yakınlaştır')}">+</button>
        <button type="button" data-zoom="out" aria-label="${T('Uzaklaştır')}">−</button>
        <button type="button" data-zoom="reset" aria-label="${T('Tüm haritayı göster')}">⤢</button>
      </div>
    </div>
    <div class="section-head"><h2>${esc(upper(T(tour.title)))}</h2><span class="muted">${T('Seyirciyi coşturamazsan salon boşalır')}</span></div>
    <div class="city-list">
      ${CITIES.map(renderCityCard).join('')}
      ${renderFinal()}
    </div>`;
  bind();
  maybeAnimateBus();
}

// ---------- Yakınlaştırma ve kalabalık azaltma ----------
function baseView() {
  const [x, y, w, h] = viewBox().split(' ').map(Number);
  return { x, y, w, h };
}

const RANK = { open: 0, cleared: 1, complete: 1, locked: 2 };

/** Görünüme göre işaret boyunu ayarlar; üst üste binecek duraklar küçük noktaya döner */
function updateMap(v) {
  const svg = root?.querySelector('.tour-map');
  if (!svg) return;
  const k = v.w / MAP_W;
  svg.style.setProperty('--k', k);
  const pins = [...svg.querySelectorAll('.pin')];
  const state = (p) => (p.classList.contains('open') ? 'open' : p.classList.contains('cleared') ? 'cleared' : p.classList.contains('complete') ? 'complete' : 'locked');
  const finalId = FINAL?.cityId;
  const order = [...pins].sort((a, b) => {
    const ra = a.dataset.id === selected ? -2 : a.dataset.id === finalId ? -1 : RANK[state(a)];
    const rb = b.dataset.id === selected ? -2 : b.dataset.id === finalId ? -1 : RANK[state(b)];
    return ra - rb || a.dataset.i - b.dataset.i;
  });
  const kept = [];
  const pad = 6 * k;
  for (const p of order) {
    const x = +p.dataset.x;
    const y = +p.dataset.y;
    const lw = +p.dataset.lw;
    let r;
    if (p.dataset.anchor === 'left') r = [x - (30 + lw) * k, y - 24 * k, x + 24 * k, y + 24 * k];
    else if (p.dataset.anchor === 'right') r = [x - 24 * k, y - 24 * k, x + (30 + lw) * k, y + 24 * k];
    else {
      const hw = Math.max(24, lw / 2) * k;
      r = [x - hw, y - 24 * k, x + hw, y + 64 * k];
    }
    const inView = r[2] > v.x && r[0] < v.x + v.w && r[3] > v.y && r[1] < v.y + v.h;
    const hit = inView && kept.some((q) => r[0] < q[2] + pad && r[2] + pad > q[0] && r[1] < q[3] + pad && r[3] + pad > q[1]);
    p.classList.toggle('mini', hit);
    if (!hit && inView) kept.push(r);
    p.setAttribute('transform', `translate(${x},${y}) scale(${k})`);
  }
  // Küçük noktalar büyük işaretlerin altında kalsın
  const bus = svg.querySelector('#tourBus');
  const firstFull = svg.querySelector('.pin:not(.mini)');
  if (firstFull) pins.filter((p) => p.classList.contains('mini')).forEach((p) => firstFull.before(p));
  if (bus) {
    bus.dataset.k = k;
    if (!busAnimating) {
      const c = CITIES[Math.max(0, Math.min(progress.seenUnlocked, unlockedCount(progress, tour)) - 1)];
      const [bx, by] = xy(c);
      bus.setAttribute('transform', `translate(${bx},${by - 46 * k}) scale(${1.5 * k})`);
    }
  }
}

function bindZoom() {
  const svg = root.querySelector('.tour-map');
  if (!svg) return;
  const base = baseView();
  zoomCtl = attachMapZoom(svg, {
    base,
    view: mapViews[tour.id],
    maxZoom: tour.fullMap ? 5 : 3,
    scroller: root,
    onChange: (v) => {
      mapViews[tour.id] = v;
      updateMap(v);
    },
  });
  root.querySelectorAll('[data-zoom]').forEach((b) =>
    b.addEventListener('click', () => {
      const z = b.dataset.zoom;
      if (z === 'in') zoomCtl.zoomBy(1.8);
      else if (z === 'out') zoomCtl.zoomBy(1 / 1.8);
      else zoomCtl.reset();
    })
  );
}

function bind() {
  bindZoom();
  root.querySelectorAll('.pin').forEach((pin) => {
    const go = () => selectCity(pin.dataset.id, true);
    pin.addEventListener('click', go);
    pin.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && go());
  });
  root.querySelectorAll('[data-song]').forEach((b) =>
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      play(b.dataset.city, b.dataset.song);
    })
  );
  root.querySelector('#openPostcards')?.addEventListener('click', () => openPostcards());
  root.querySelectorAll('[data-tour]').forEach((b) => b.addEventListener('click', () => setTour(b.dataset.tour)));
}

function selectCity(id, scroll) {
  selected = id;
  root.querySelectorAll('.pin').forEach((p) => p.classList.toggle('sel', p.dataset.id === id));
  if (zoomCtl) updateMap(zoomCtl.view());
  root.querySelectorAll('.city-card').forEach((c) => c.classList.toggle('sel', c.dataset.city === id));
  if (scroll) root.querySelector(`.city-card[data-city="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ---------- Otobüs animasyonu: yeni açılan durağa sürer ----------
function maybeAnimateBus() {
  const unlocked = unlockedCount(progress, tour);
  if (busAnimating || progress.seenUnlocked >= unlocked) return;
  const from = CITIES[progress.seenUnlocked - 1];
  const to = CITIES[unlocked - 1];
  const bus = root.querySelector('#tourBus');
  if (!bus || !from || !to) return;
  busAnimating = true;
  const [x0, y0] = xy(from);
  const [x1, y1] = xy(to);
  const dur = 1600;
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const x = x0 + (x1 - x0) * e;
    const bk = Number(bus.dataset.k || 1);
    const y = y0 + (y1 - y0) * e - (46 + Math.sin(Math.PI * e) * 24) * bk;
    bus.setAttribute('transform', `translate(${x},${y}) scale(${(x1 < x0 ? -1.5 : 1.5) * bk},${1.5 * bk})`);
    if (k < 1) requestAnimationFrame(step);
    else {
      busAnimating = false;
      progress = { ...progress, seenUnlocked: unlocked };
      saveProgress(progress);
      selected = to.id;
      render();
      toast(T('Yeni durak: {city}!', { city: to.name }));
    }
  };
  setTimeout(() => {
    // Kartpostal penceresi açıksa otobüs, pencere kapanınca yola çıksın
    if (!$('postcards').classList.contains('hidden') || !$('result').classList.contains('hidden')) {
      busAnimating = false;
      return;
    }
    requestAnimationFrame(step);
  }, 350);
}

// ---------- Kartpostallar ----------
function postcardHtml(c) {
  const venue = VENUES[c.venue];
  const accent = '#' + venue.accent.toString(16).padStart(6, '0');
  const stars = c.songs.reduce((s, id) => s + songStars(progress, c.id, id), 0);
  return `
    <div class="postcard" style="--pc:${accent}">
      <div class="pc-left">
        <div class="pc-greet">${T('Selamlar')}${setting('name') ? ` ${esc(setting('name'))}` : ''},</div>
        <div class="pc-city">${esc(c.name)}</div>
        <div class="pc-region">${esc(T(c.region))} · ${esc(T(venue.name))}</div>
        <p class="pc-fact">${esc(T(c.fact))}</p>
      </div>
      <div class="pc-right">
        <div class="pc-stamp"><span>${VENUE_ICON[c.venue]}</span><small>${esc(c.name.toLocaleUpperCase('tr'))}</small></div>
        <div class="pc-stars">${starRow(stars, c.songs.length * 3)}</div>
      </div>
    </div>`;
}

function openPostcards(highlight) {
  const list = CITIES.map((c) =>
    cityComplete(progress, c)
      ? postcardHtml(c)
      : `<div class="postcard empty"><span>✉</span><b>${esc(c.name)}</b><small>${T('Duraktaki tüm eserleri tamamla')}</small></div>`
  ).join('');
  $('pcBody').innerHTML = highlight ? postcardHtml(highlight) : list;
  $('pcTitle').textContent = T(highlight ? 'Yeni kartpostal!' : 'Kartpostallar');
  $('postcards').classList.remove('hidden');
}
$('pcClose').addEventListener('click', () => {
  $('postcards').classList.add('hidden');
  render();
});

// ---------- Konser ----------
function play(cityId, songId) {
  const params = concertParams(cityId, songId, tour);
  startSession(params, {
    onResult: (r) => onConcertEnd(params, r),
    onExit: () => render(),
  });
}

function concertTitle(c) {
  if (!c) return T('Konser bitti');
  if (c.stars === 0) return T('Seyirci salonu terk etti');
  if (c.standingOvation) return T('Ayakta alkış! 👏');
  if (c.stars === 3) return T('Harika konser!');
  return T('Konser tamamlandı');
}

function onConcertEnd(params, r) {
  const { cityId, songId } = params.concert;
  const c = r.concert;
  const prev = songResult(progress, cityId, songId);
  const notes = [];
  let changes = null;
  if (r.won && c.stars > 0) {
    const out = recordResult(progress, cityId, songId, { stars: c.stars, attendancePct: c.attendancePct, score: r.score }, tour);
    progress = out.progress;
    changes = out.changes;
    saveProgress(progress);
    if (changes.newCity) notes.push(`🚌 ${T('Yeni durak açıldı: <b>{city}</b>', { city: esc(changes.newCity.name) })}`);
    if (changes.postcard) notes.push(`✉ ${T('<b>{city}</b> kartpostalını kazandın', { city: esc(changes.postcard.name) })}`);
    if (changes.finalUnlocked) notes.push(`🏆 ${T('<b>{name}</b> açıldı!', { name: esc(T(FINAL.title)) })}`);
    if (cityId === FINAL.id && !prev) notes.push(`🎉 ${T('{name} tamamlandı!', { name: esc(T(tour.title)) })}`);
  } else {
    notes.push(T(c.present === 0 ? 'Son seyirci de çıktı. Kombo yaparak coşkuyu yüksek tut.' : 'Coşku sıfırlandı. Hatalar seyirciyi soğutur, kombolar ısıtır.'));
  }
  if (c.stars > 0 && c.stars < 3) {
    notes.push(T(c.attendance < 0.95 ? "3 yıldız için seyircinin en az %95'i sonuna kadar kalmalı." : '3 yıldız için en fazla 2 hata yapabilirsin.'));
  }

  const venue = params.concert.venue;
  showResult(
    {
      title: concertTitle(c),
      subtitle: `${T(params.song.title)} · ${T(venue.name)}`,
      stars: c.stars,
      isNew: Boolean(changes?.improvedStars && prev),
      stats: [
        [T('Skor'), r.score],
        [T('Kalan seyirci'), `${c.present}/${c.crowdSize}`],
        [T('En uzun kombo'), r.maxCombo],
        [T(r.won ? 'Sonuna kadar kalan' : 'İlerleme'), r.won ? `%${c.attendancePct}` : `%${r.progress}`],
      ],
      notes,
      backLabel: T('Turneye Dön'),
    },
    () => {
      if (changes?.postcard) openPostcards(changes.postcard);
      else render();
    }
  );
}

export function mountTour(el) {
  root = el;
  if (!selected) {
    const last = CITIES[Math.max(0, Math.min(progress.seenUnlocked, unlockedCount(progress, tour)) - 1)];
    selected = last.id;
  }
  render();
}

export const refreshTour = () => render();

// Test ve hata ayıklama için
export const _tour = {
  get progress() {
    return progress;
  },
  reset() {
    progress = loadProgress();
    render();
  },
};
