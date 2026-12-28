// Rekor sekmesi: oyun panosu, kural penceresi ve sonuç
import { MODES, modeById, medalFor, lowerIsBetter } from '../record/modes.js';
import { loadRecords, saveRecords, addResult, medalCount } from '../record/store.js';
import { startSession } from '../app/session.js';
import { showResult } from './results.js';
import { $, esc } from './dom.js';
import { T, num } from '../i18n.js';
import { setting } from '../settings.js';

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  flag: svg('<path d="M5 21V4m0 1h13l-3 4 3 4H5"/>'),
  clock: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'),
  bolt: svg('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
  wind: svg('<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8a3 3 0 1 1-3 3"/>'),
  trap: svg('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m9 9 6 6m0-6-6 6"/>'),
  moon: svg('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>'),
};
const MEDALS = ['bronze', 'silver', 'gold'];
const MEDAL_NAMES = ['Bronz', 'Gümüş', 'Altın'];

let root = null;
let records = null;

const unit = (m) => (lowerIsBetter(m) ? T('sn') : T(m.unit ?? 'karo'));
const fmt = (m, v) => (lowerIsBetter(m) ? num(v, 2) : String(v));
const withUnit = (m, v) => `${fmt(m, v)} ${unit(m)}`;
const medalDots = (n) => `<span class="medals">${MEDALS.map((k, i) => `<i class="${k} ${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

function render() {
  records = loadRecords();
  root.innerHTML = `
    <div class="section-head">
      <h2>${T('REKORUNU KIR')}</h2>
      <span class="hint">${T('Madalya')} ${medalCount(records)}/${MODES.length * 3}</span>
    </div>
    <div class="rec-board">
      ${MODES.map((m) => {
        const best = records[m.id].top[0];
        return `
          <div class="rec-cell">
            <button class="rec-play" data-mode="${m.id}">
              <span class="rec-icon">${ICONS[m.icon]}</span>
              <span class="rec-name">${T(m.name)}</span>
              <span class="rec-short">${T(m.short)}</span>
              <span class="rec-best">${best == null ? T('Henüz oynamadın') : `<b>${withUnit(m, best)}</b>`}</span>
              ${medalDots(medalFor(m, best))}
            </button>
            <button class="rec-info" data-info="${m.id}" aria-label="${esc(T('{name}: kurallar ve sıralama', { name: T(m.name) }))}">i</button>
          </div>`;
      }).join('')}
    </div>
    <p class="rec-tip">${T('Her dokunuşun bir türkünün sıradaki notasını çalar.')}</p>`;
  root.querySelectorAll('[data-mode]').forEach((b) =>
    b.addEventListener('click', () => {
      const m = modeById(b.dataset.mode);
      // İlk kez oynanan oyunda önce kurallar gösterilir, sonrasında tek dokunuşla başlar
      if (records[m.id].plays) play(m);
      else openInfo(m);
    })
  );
  root.querySelectorAll('[data-info]').forEach((b) => b.addEventListener('click', () => openInfo(modeById(b.dataset.info))));
}

function openInfo(m) {
  const { top, plays } = records[m.id];
  const got = medalFor(m, top[0]);
  $('recTitle').textContent = T(m.name);
  $('recBody').innerHTML = `
    <ul class="rec-rules">${m.rules.map((r) => `<li>${T(r)}</li>`).join('')}</ul>
    <div class="rec-goals">${m.medals
      .map((v, i) => `<div class="${i < got ? 'got' : ''}"><i class="${MEDALS[i]} on"></i><b>${lowerIsBetter(m) ? v : `${v}+`}</b><span>${T(MEDAL_NAMES[i])} · ${unit(m)}</span></div>`)
      .join('')}</div>
    ${
      top.length
        ? `<h3>${T('En iyi sonuçların')}</h3><ol class="rec-top">${top.map((v) => `<li>${withUnit(m, v)}</li>`).join('')}</ol><p class="muted">${T('{n} kez oynadın', { n: plays })}</p>`
        : ''
    }`;
  $('recStart').onclick = () => {
    $('recInfo').classList.add('hidden');
    play(m);
  };
  $('recInfo').classList.remove('hidden');
}

function play(m) {
  startSession({ scene: 'RecordScene', mode: m, best: records[m.id].top[0] ?? null }, { onResult: (r) => onEnd(m, r), onExit: render });
}

const REASONS = {
  done: 'Bitirdin!',
  time: 'Süre doldu',
  missed: 'Karo kaçtı',
  wrong: 'Yanlış yere bastın',
  trap: 'Tuzağa bastın',
};

function onEnd(m, r) {
  const out = addResult(records, m.id, r.value);
  records = out.records;
  saveRecords(records);
  const best = records[m.id].top[0] ?? null;
  const medal = medalFor(m, r.value);
  const notes = [];
  if (!out.isNew && r.value !== null && out.prev !== null) {
    const gap = Math.abs(r.value - out.prev);
    if (gap === 0) notes.push(T('Rekorunu yakaladın, geçmene bir adım kaldı!'));
    else if (gap <= Math.max(lowerIsBetter(m) ? 1 : 5, out.prev * 0.1)) notes.push(T('Rekoruna yalnızca <b>{gap}</b> kaldı!', { gap: withUnit(m, gap) }));
  }
  if (r.value === null) notes.push(T('{n} karo daha bassaydın bitiyordu.', { n: m.goal - r.tiles }));
  if (medal < 3) {
    const vars = { medal: T(MEDAL_NAMES[medal]), goal: `${m.medals[medal]} ${unit(m)}` };
    notes.push(lowerIsBetter(m) ? T('{medal} madalya için {goal} ya da altı.', vars) : T('{medal} madalya için {goal}.', vars));
  }
  // Oturumun parametresi de güncellensin ki "Tekrar" yeni rekora göre yarışsın
  showResult(
    {
      title: out.isNew ? T('Yeni rekor!') : T(REASONS[r.reason]),
      subtitle: out.isNew ? `${T(m.name)} · ${T(REASONS[r.reason])}` : T(m.name),
      medals: medal,
      isNew: false,
      stats: [
        [T('Sonuç'), r.value === null ? '—' : withUnit(m, r.value)],
        [T('Rekor'), best === null ? '—' : withUnit(m, best)],
        [T('Hız'), `${num(r.pace, 1)} ${T('karo/sn')}`],
        [T('Süre'), `${num(r.time, 1)} ${T('sn')}`],
      ],
      notes,
      backLabel: T('Oyunlar'),
      retryLabel: T('Tekrar'),
      retryParams: { best },
      share: r.value ? shareMessage(m, r.value) : null,
    },
    render
  );
}

function shareMessage(m, value) {
  const vars = { name: setting('name'), mode: T(m.name), result: withUnit(m, value) };
  return vars.name
    ? T("{name}, Piyano Sahnesi'nde {mode} oyununda {result} yaptı. Geçebilir misin? 🎹", vars)
    : T("Piyano Sahnesi'nde {mode} oyununda {result} yaptım. Geçebilir misin? 🎹", vars);
}

export function mountRecord(el) {
  root = el;
  $('recClose').addEventListener('click', () => $('recInfo').classList.add('hidden'));
  render();
}
