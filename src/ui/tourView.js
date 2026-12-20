// Anadolu Turnesi ekranı: Türkiye haritası, rota, duraklar, kartpostallar ve final.
import { CITIES, FINAL } from '../tour/cities.js';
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
import { loadProgress, saveProgress } from '../tour/store.js';
import { concertParams, songById } from '../tour/concerts.js';
import { startSession } from '../app/session.js';
import { showResult } from './results.js';
import { getCareer, setCareer } from '../app/careerState.js';
import { applyConcert, hasFameFor, fameRequirement } from '../career/career.js';
import { levelFor } from '../career/fame.js';
import { showLevelUp } from './levelUp.js';
import { tl, num } from './format.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const starRow = (n, max = 3) =>
  `<span class="mini-stars">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</span>`;

let progress = loadProgress();
let root = null;
let selected = null; // seçili durak id
let busAnimating = false;

const VENUE_ICON = { kahvehane: '☕', dugun: '💃', konservatuvar: '🎻', meydan: '🏙️', festival: '❄️', konser: '🎹' };

// ---------- Harita ----------
function routePath() {
  return CITIES.map((c, i) => `${i ? 'L' : 'M'}${CITY_XY[c.id][0]},${CITY_XY[c.id][1]}`).join(' ');
}

function cityState(c, i) {
  if (!isCityUnlocked(progress, i)) return 'locked';
  if (!hasFameFor(getCareer(), c.id)) return 'fame';
  if (cityComplete(progress, c)) return 'complete';
  if (cityCleared(progress, c)) return 'cleared';
  return 'open';
}

function renderMap() {
  const shownUnlocked = Math.min(progress.seenUnlocked, unlockedCount(progress));
  const pins = CITIES.map((c, i) => {
    const [x, y] = CITY_XY[c.id];
    const state = i < shownUnlocked ? cityState(c, i) : 'locked';
    const sel = c.id === selected ? 'sel' : '';
    return `
      <g class="pin ${state} ${sel}" data-id="${c.id}" transform="translate(${x},${y})" role="button" tabindex="0" aria-label="${esc(c.name)}">
        <circle class="pin-hit" r="46"/>
        <circle class="pin-halo" r="32"/>
        <circle class="pin-dot" r="21"/>
        <text class="pin-icon" y="8">${state === 'locked' ? '🔒' : state === 'fame' ? '★' : state === 'complete' ? '✉' : i + 1}</text>
        ${c.id === 'istanbul'
          ? `<text class="pin-label" x="-30" y="10" style="text-anchor:end">${esc(c.name)}</text>`
          : c.id === 'kastamonu'
            ? `<text class="pin-label" x="30" y="10" style="text-anchor:start">${esc(c.name)}</text>`
            : `<text class="pin-label" y="56">${esc(c.name)}</text>`}
      </g>`;
  }).join('');
  const done = CITIES.slice(0, shownUnlocked).map((c) => `${CITY_XY[c.id][0]},${CITY_XY[c.id][1]}`).join(' ');
  const busAt = CITY_XY[CITIES[Math.max(0, shownUnlocked - 1)].id];
  return `
    <svg class="tour-map" viewBox="0 0 ${MAP_W} ${MAP_H}" preserveAspectRatio="xMidYMid meet" aria-label="Türkiye turne haritası">
      <defs>
        <linearGradient id="landGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#232a3a"/><stop offset="1" stop-color="#171c28"/>
        </linearGradient>
      </defs>
      <path class="land" d="${TURKEY_PATH}" fill="url(#landGrad)"/>
      <path class="route" d="${routePath()}"/>
      ${shownUnlocked > 1 ? `<polyline class="route-done" points="${done}"/>` : ''}
      ${pins}
      <g id="tourBus" class="bus" transform="translate(${busAt[0]},${busAt[1] - 46}) scale(1.5)">
        <rect x="-22" y="-12" width="44" height="22" rx="6"/>
        <rect class="bus-win" x="-17" y="-8" width="9" height="8" rx="1.5"/>
        <rect class="bus-win" x="-5" y="-8" width="9" height="8" rx="1.5"/>
        <rect class="bus-win" x="7" y="-8" width="9" height="8" rx="1.5"/>
        <circle class="bus-wheel" cx="-12" cy="11" r="4.5"/><circle class="bus-wheel" cx="12" cy="11" r="4.5"/>
      </g>
    </svg>`;
}

// ---------- Paneller ----------
function renderStats() {
  const t = totals(progress);
  const finalDone = (songResult(progress, FINAL.id, FINAL.id)?.stars ?? 0) > 0;
  return `
    <div class="tour-stats">
      <div class="chip"><b>${t.citiesCleared}/${t.cities}</b><span>Durak</span></div>
      <div class="chip"><b>★ ${t.stars}/${t.maxStars}</b><span>Yıldız</span></div>
      <button class="chip chip-btn" id="openPostcards"><b>✉ ${t.postcards}/${t.cities}</b><span>Kartpostal</span></button>
      <div class="chip ${finalDone ? 'gold-chip' : ''}"><b>${finalDone ? '🏆' : finalUnlocked(progress) ? '🎟️' : '🔒'}</b><span>Final</span></div>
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
          <div class="city-info"><h3>${esc(c.name)}</h3><p>${esc(c.region)} · ${esc(venue.name)}</p></div>
        </div>
        <p class="city-lock">${esc(prev.name)} durağında bir konseri tamamla, otobüs buraya gelsin.</p>
      </div>`;
  }
  if (state === 'fame') {
    // Rota açık ama ün yetmiyor: ne kadar eksik olduğunu ve nasıl kapatılacağını göster
    const need = fameRequirement(c.id);
    const have = getCareer().fame;
    const lvl = levelFor(need);
    return `
      <div class="city-card fame-lock ${c.id === selected ? 'sel' : ''}" data-city="${c.id}">
        <div class="city-head">
          <div class="city-num">★</div>
          <div class="city-info"><h3>${esc(c.name)}</h3><p>${VENUE_ICON[c.venue]} ${esc(venue.name)} · ${venue.crowd} kişi</p></div>
        </div>
        <div class="fame-need">
          <div class="fn-row"><span>Organizatör en az <b>${num(need)} ün</b> istiyor${lvl.fame === need ? ` (${esc(lvl.name)})` : ''}</span><b>${num(have)} / ${num(need)}</b></div>
          <div class="fn-track"><i style="width:${Math.round(Math.min(1, have / need) * 100)}%"></i></div>
          <p>Önceki duraklarda daha çok yıldız al ya da diğer eserleri çal: her yeni rekor ün kazandırır.</p>
        </div>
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
            <span class="ts-meta">${esc(s.composer)}${r ? ` · Salonun %${r.attendancePct}'i kaldı` : ''}</span>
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
          <p>${VENUE_ICON[c.venue]} ${esc(venue.name)} · ${venue.crowd} kişi · <span class="lvl">${esc(c.level.label)}</span></p>
        </div>
      </div>
      <div class="tour-songs">${songs}</div>
    </div>`;
}

function renderFinal() {
  const routeOpen = finalUnlocked(progress);
  const fameOk = hasFameFor(getCareer(), FINAL.id);
  const open = routeOpen && fameOk;
  const r = songResult(progress, FINAL.id, FINAL.id);
  const venue = VENUES[FINAL.venue];
  if (!open) {
    return `
      <div class="final-card locked">
        <div class="final-title">🏆 ${esc(FINAL.title)}</div>
        <p>${routeOpen
          ? `Final için en az <b>${num(fameRequirement(FINAL.id))} ün</b> gerekiyor. Sende ${num(getCareer().fame)} var.`
          : `Tüm duraklarda en az bir konser tamamla. Final, İstanbul'daki ${esc(venue.name)}'nda.`}</p>
      </div>`;
  }
  return `
    <div class="final-card open">
      <div class="final-title">🏆 ${esc(FINAL.title)}</div>
      <p>Turnede çaldığın beş türkü art arda, tek konserde. ${venue.crowd} kişilik salon dolu.</p>
      <button class="btn gold-btn final-btn" data-city="${FINAL.id}" data-song="${FINAL.id}">
        ${r ? `Tekrar Çık ${starRow(r.stars)}` : 'Sahneye Çık'}
      </button>
    </div>`;
}

function render() {
  if (!root) return;
  root.innerHTML = `
    ${renderStats()}
    <div class="map-wrap">${renderMap()}</div>
    <div class="section-head"><h2>ANADOLU TURNESİ</h2><span class="muted">Seyirciyi coşturamazsan salon boşalır</span></div>
    <div class="city-list">
      ${CITIES.map(renderCityCard).join('')}
      ${renderFinal()}
    </div>`;
  bind();
  maybeAnimateBus();
}

function bind() {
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
}

function selectCity(id, scroll) {
  selected = id;
  root.querySelectorAll('.pin').forEach((p) => p.classList.toggle('sel', p.dataset.id === id));
  root.querySelectorAll('.city-card').forEach((c) => c.classList.toggle('sel', c.dataset.city === id));
  if (scroll) root.querySelector(`.city-card[data-city="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ---------- Otobüs animasyonu: yeni açılan durağa sürer ----------
function maybeAnimateBus() {
  const unlocked = unlockedCount(progress);
  if (busAnimating || progress.seenUnlocked >= unlocked) return;
  const from = CITIES[progress.seenUnlocked - 1];
  const to = CITIES[unlocked - 1];
  const bus = root.querySelector('#tourBus');
  if (!bus || !from || !to) return;
  busAnimating = true;
  const [x0, y0] = CITY_XY[from.id];
  const [x1, y1] = CITY_XY[to.id];
  const dur = 1600;
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const x = x0 + (x1 - x0) * e;
    const y = y0 + (y1 - y0) * e - 46 - Math.sin(Math.PI * e) * 24;
    bus.setAttribute('transform', `translate(${x},${y}) scale(${x1 < x0 ? -1.5 : 1.5},1.5)`);
    if (k < 1) requestAnimationFrame(step);
    else {
      busAnimating = false;
      progress = { ...progress, seenUnlocked: unlocked };
      saveProgress(progress);
      selected = to.id;
      render();
      toast(`Yeni durak: ${to.name}!`);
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

function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 400);
  }, 2200);
}

// ---------- Kartpostallar ----------
function postcardHtml(c) {
  const venue = VENUES[c.venue];
  const accent = '#' + venue.accent.toString(16).padStart(6, '0');
  const stars = c.songs.reduce((s, id) => s + songStars(progress, c.id, id), 0);
  return `
    <div class="postcard" style="--pc:${accent}">
      <div class="pc-left">
        <div class="pc-greet">Selamlar,</div>
        <div class="pc-city">${esc(c.name)}</div>
        <div class="pc-region">${esc(c.region)} · ${esc(venue.name)}</div>
        <p class="pc-fact">${esc(c.fact)}</p>
      </div>
      <div class="pc-right">
        <div class="pc-stamp"><span>${VENUE_ICON[c.venue]}</span><small>${esc(c.name.toUpperCase())}</small></div>
        <div class="pc-stars">${starRow(stars, c.songs.length * 3)}</div>
      </div>
    </div>`;
}

function openPostcards(highlight) {
  const list = CITIES.map((c) =>
    cityComplete(progress, c)
      ? postcardHtml(c)
      : `<div class="postcard empty"><span>✉</span><b>${esc(c.name)}</b><small>Duraktaki tüm eserleri tamamla</small></div>`
  ).join('');
  $('pcBody').innerHTML = highlight ? postcardHtml(highlight) : list;
  $('pcTitle').textContent = highlight ? 'Yeni kartpostal!' : 'Kartpostallar';
  $('postcards').classList.remove('hidden');
}
$('pcClose').addEventListener('click', () => {
  $('postcards').classList.add('hidden');
  render();
});

// ---------- Konser ----------
function play(cityId, songId) {
  const params = concertParams(cityId, songId);
  startSession(params, {
    onResult: (r) => onConcertEnd(params, r),
    onExit: () => render(),
  });
}

function concertTitle(c) {
  if (!c) return 'Konser bitti';
  if (c.stars === 0) return 'Seyirci salonu terk etti';
  if (c.standingOvation) return 'Ayakta alkış! 👏';
  if (c.stars === 3) return 'Harika konser!';
  return 'Konser tamamlandı';
}

function onConcertEnd(params, r) {
  const { cityId, songId } = params.concert;
  const c = r.concert;
  const prev = songResult(progress, cityId, songId);
  const notes = [];
  let changes = null;
  if (r.won && c.stars > 0) {
    const out = recordResult(progress, cityId, songId, { stars: c.stars, attendancePct: c.attendancePct, score: r.score });
    progress = out.progress;
    changes = out.changes;
    saveProgress(progress);
    if (changes.newCity) notes.push(`🚌 Yeni durak açıldı: <b>${esc(changes.newCity.name)}</b>`);
    if (changes.postcard) notes.push(`✉ <b>${esc(changes.postcard.name)}</b> kartpostalını kazandın`);
    if (changes.finalUnlocked) notes.push('🏆 <b>Büyük Final</b> açıldı! İstanbul seni bekliyor');
    if (cityId === FINAL.id && !prev) notes.push('🎉 Anadolu Turnesi tamamlandı!');
  } else {
    notes.push(c.present === 0 ? 'Son seyirci de çıktı. Kombo yaparak coşkuyu yüksek tut.' : 'Coşku sıfırlandı. Hatalar seyirciyi soğutur, kombolar ısıtır.');
  }
  if (c.stars > 0 && c.stars < 3) {
    notes.push(c.attendance < 0.95 ? '3 yıldız için seyircinin en az %95\'i sonuna kadar kalmalı.' : '3 yıldız için en fazla 2 hata yapabilirsin.');
  }

  // Kariyer: ün ve bilet geliri
  const venue = params.concert.venue;
  const before = getCareer();
  const cr = applyConcert(before, {
    cityId,
    songId,
    venueId: venue.id,
    isFinal: cityId === FINAL.id,
    crowd: c.crowdSize,
    stars: c.stars,
    attendance: c.attendance,
    ovation: c.standingOvation,
  });
  setCareer(cr.career);
  const k = cr.changes;
  const career = {
    fameGain: k.fame,
    fameNote: c.stars === 0 ? 'Kaybedilen konser ün kazandırmaz' : k.fame === 0 ? `Rekorun ${num(k.prevBest)} ün, geçemedin` : k.prevBest ? `Yeni rekor, önceki ${num(k.prevBest)}` : 'İlk kez',
    income: k.income.total,
    incomeNote: c.stars === 0
      ? 'Bilet parası iade edildi'
      : [
          `${c.crowdSize} kişi × ${tl(k.ticket)}${c.attendance < 1 ? ` × %${c.attendancePct}` : ''}`,
          k.income.decay < 1 ? `tekrar %${Math.round(k.income.decay * 100)}` : '',
          k.income.tip ? `bahşiş +${tl(k.income.tip)}` : '',
          k.income.boost ? `afiş +${tl(k.income.boost)}` : '',
        ].filter(Boolean).join(' · '),
    fameFrom: k.fameBefore,
    fameTo: cr.career.fame,
  };
  showResult(
    {
      title: concertTitle(c),
      subtitle: `${params.song.title} · ${venue.name}`,
      stars: c.stars,
      isNew: Boolean(changes?.improvedStars && prev),
      stats: [
        ['Skor', r.score],
        ['Kalan seyirci', `${c.present}/${c.crowdSize}`],
        ['En uzun kombo', r.maxCombo],
        [r.won ? 'Sonuna kadar kalan' : 'İlerleme', r.won ? `%${c.attendancePct}` : `%${r.progress}`],
      ],
      notes,
      career,
      backLabel: 'Turneye Dön',
    },
    () => {
      const next = () => {
        if (changes?.postcard) openPostcards(changes.postcard);
        else render();
      };
      if (k.levelUp) showLevelUp(k.newLevel, next);
      else next();
    }
  );
}

export function mountTour(el) {
  root = el;
  if (!selected) {
    const last = CITIES[Math.max(0, Math.min(progress.seenUnlocked, unlockedCount(progress)) - 1)];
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
