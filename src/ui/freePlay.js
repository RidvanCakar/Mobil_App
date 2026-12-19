// Serbest mod: zorluk seçimi ve tüm repertuvar (klasik can sistemiyle)
import { SONGS, DIFFICULTIES, CATEGORIES } from '../songs.js';
import { load, save, getBest, setBest } from '../storage.js';
import { startSession } from '../app/session.js';
import { showResult } from './results.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n)).replace('.', ',');

let diffId = load('diff', 'normal');
const getDiff = () => DIFFICULTIES.find((d) => d.id === diffId) ?? DIFFICULTIES[2];

function renderDiff() {
  $('diffGrid').innerHTML = DIFFICULTIES.map(
    (d) => `
      <button class="diff ${d.id === diffId ? 'selected' : ''}" data-id="${d.id}">
        <span class="diff-name">${d.name}</span>
        <span class="diff-sub">${fmt(d.mult)}x · ${d.tag}</span>
      </button>`
  ).join('');
  $('diffHint').textContent = getDiff().hint;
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
    const header = s.category !== lastCat ? `<div class="cat-head">${CATEGORIES[s.category]}</div>` : '';
    lastCat = s.category;
    return `${header}
      <div class="song" data-id="${s.id}" role="button" tabindex="0">
        <div class="song-info">
          <div class="song-title">
            <h3>${s.title}</h3>
            <span class="badge ${s.endless ? 'teal' : ''} ${s.category === 'turku' ? 'red' : ''}">${s.badge}</span>
          </div>
          <div class="song-meta">
            ${s.composer} <span class="dot">•</span> ${s.bpm} BPM
            ${best ? `<span class="best">En iyi: ${best}</span>` : ''}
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
  if (r.endless) return r.score >= 200 ? 3 : r.score >= 100 ? 2 : r.score >= 40 ? 1 : 0;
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
  if (r.endless) extra = ['Mod', 'Sonsuz'];
  else if (diff.noFail) extra = ['Kaçırılan', r.misses];
  else if (r.won) extra = ['Kalan can', `${'♥'.repeat(r.livesLeft)}${'♡'.repeat(diff.lives - r.livesLeft)}`];
  else extra = ['İlerleme', `%${r.progress}`];
  showResult(
    {
      title: r.won ? 'Tebrikler! 🎉' : r.endless ? 'Harika gidiyordun!' : 'Kaçırdın!',
      subtitle: `${song.title} · ${diff.name}`,
      stars: starsFor(r),
      isNew: isNew && r.score > 0,
      stats: [['Skor', r.score], ['En iyi', Math.max(prev, r.score)], ['En uzun kombo', r.maxCombo], extra],
      notes: [],
      backLabel: 'Menüye Dön',
    },
    renderSongs
  );
}

export function mountFreePlay() {
  renderDiff();
  renderSongs();
}
export const refreshFreePlay = renderSongs;
