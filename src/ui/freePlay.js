// Serbest mod: zorluk seçimi ve tüm repertuvar (klasik can sistemiyle)
import { SONGS, DIFFICULTIES, CATEGORIES } from '../songs.js';
import { load, save, getBest, setBest } from '../storage.js';
import { startSession } from '../app/session.js';
import { showResult } from './results.js';
import { $ } from './dom.js';
import { T, credit, lang } from '../i18n.js';

const fmtMult = (n) => n.toLocaleString(lang(), { minimumFractionDigits: 1 });

let diffId = load('diff', 'normal');
const getDiff = () => DIFFICULTIES.find((d) => d.id === diffId) ?? DIFFICULTIES[2];

function renderDiff() {
  $('diffGrid').innerHTML = DIFFICULTIES.map(
    (d) => `
      <button class="diff ${d.id === diffId ? 'selected' : ''}" data-id="${d.id}">
        <span class="diff-name">${T(d.name)}</span>
        <span class="diff-sub">${fmtMult(d.mult)}x · ${T(d.tag)}</span>
      </button>`
  ).join('');
  $('diffHint').textContent = T(getDiff().hint);
  $('diffGrid').querySelectorAll('.diff').forEach((b) =>
    b.addEventListener('click', () => {
      diffId = b.dataset.id;
      save('diff', diffId);
      renderDiff();
      renderSongs();
    })
  );
}

function renderSongs() {
  let lastCat = null;
  $('songList').innerHTML = SONGS.map((s) => {
    const best = getBest(s.id, diffId);
    const header = s.category !== lastCat ? `<div class="cat-head">${T(CATEGORIES[s.category])}</div>` : '';
    lastCat = s.category;
    return `${header}
      <div class="song" data-id="${s.id}" role="button" tabindex="0">
        <div class="song-info">
          <div class="song-title">
            <h3>${s.title}</h3>
            <span class="badge ${s.category === 'turku' ? 'red' : ''}">${T(s.badge)}</span>
          </div>
          <div class="song-meta">
            ${credit(s.composer)} <span class="dot">•</span> ${s.bpm} BPM
            ${best ? `<span class="best">${T('En iyi')}: ${best}</span>` : ''}
          </div>
        </div>
        <span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg></span>
      </div>`;
  }).join('');
  $('songList').querySelectorAll('.song').forEach((el) => {
    const start = () => play(SONGS.find((s) => s.id === el.dataset.id));
    el.addEventListener('click', start);
    el.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && start());
  });
}

function starsFor(r) {
  if (!r.won) return 0;
  return r.misses === 0 ? 3 : r.misses <= 2 ? 2 : 1;
}

function play(song) {
  if (!song) return;
  const diff = getDiff();
  startSession({ song, diff }, { onResult: (r) => onEnd(song, diff, r), onExit: renderSongs });
}

function onEnd(song, diff, r) {
  const prev = getBest(song.id, diff.id);
  const isNew = r.score > prev;
  if (isNew) setBest(song.id, diff.id, r.score);
  let extra;
  if (diff.noFail) extra = [T('Kaçırılan'), r.misses];
  else if (r.won) extra = [T('Kalan can'), `${'♥'.repeat(r.livesLeft)}${'♡'.repeat(diff.lives - r.livesLeft)}`];
  else extra = [T('İlerleme'), `%${r.progress}`];
  showResult(
    {
      title: r.won ? T('Tebrikler! 🎉') : T('Kaçırdın!'),
      subtitle: `${song.title} · ${T(diff.name)}`,
      stars: starsFor(r),
      isNew: isNew && r.score > 0,
      stats: [[T('Skor'), r.score], [T('En iyi'), Math.max(prev, r.score)], [T('En uzun kombo'), r.maxCombo], extra],
      notes: [],
      backLabel: T('Menüye Dön'),
    },
    renderSongs
  );
}

export function mountFreePlay() {
  renderDiff();
  renderSongs();
}
export const refreshFreePlay = renderSongs;
