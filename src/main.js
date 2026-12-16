import './style.css';
import Phaser from 'phaser';
import { GameScene } from './GameScene.js';
import { SONGS, DIFFICULTIES, CATEGORIES } from './songs.js';
import { unlockAudio, isMuted, setMuted, loadPiano, stopAll } from './audio.js';
import { initPiano, setPianoActive } from './piano.js';
import { load, save, getBest, setBest } from './storage.js';

const $ = (id) => document.getElementById(id);

const ICON_SOUND = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke-width="2" stroke-linecap="round"/></svg>`;
const ICON_MUTE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="m16 9 6 6m0-6-6 6" fill="none" stroke-width="2" stroke-linecap="round"/></svg>`;
const fmt = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n)).replace('.', ',');

let mode = 'tiles';
let diffId = load('diff', 'normal');
let game = null;
let current = null; // { song, diff }

// ---------- Ses düğmesi ----------
function renderMute() {
  $('muteBtn').innerHTML = isMuted() ? ICON_MUTE : ICON_SOUND;
  $('muteBtn').classList.toggle('off', isMuted());
}
$('muteBtn').addEventListener('click', () => {
  unlockAudio();
  setMuted(!isMuted());
  renderMute();
});

// ---------- Sekmeler ----------
document.querySelectorAll('.tab').forEach((tab) =>
  tab.addEventListener('click', () => setMode(tab.dataset.mode))
);

function setMode(m) {
  mode = m;
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.mode === m));
  $('tilesPanel').classList.toggle('hidden', m !== 'tiles');
  $('pianoPanel').classList.toggle('hidden', m !== 'piano');
  $('footLeft').textContent =
    m === 'tiles' ? 'Şeritlere dokun veya D F J K tuşları' : 'Tuşlara dokun veya klavyeyle çal';
  setPianoActive(m === 'piano');
}

// ---------- Zorluk ----------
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

// ---------- Eser listesi ----------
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
    const start = () => startSong(SONGS.find((s) => s.id === el.dataset.id));
    el.addEventListener('click', start);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') start();
    });
  });
}

// ---------- Oyun ----------
function createGame() {
  // Oyun alanını telefon ekranının oranına göre ayarla (üstte/altta boşluk kalmasın)
  const ratio = Math.min(2.3, Math.max(1.5, window.innerHeight / window.innerWidth));
  const height = Math.round(720 * ratio);
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#07080c',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: 720, height },
    input: { activePointers: 4, keyboard: false },
    scene: [],
  });
  game.scene.add('GameScene', GameScene, false);
}

function runScene() {
  $('result').classList.add('hidden');
  game.scene.start('GameScene', { ...current, onEnd: showResult, onExit: exitToMenu });
}

function startSong(song) {
  if (!song) return;
  unlockAudio(); // iPhone'da ses ancak dokunuşla açılır
  current = { song, diff: getDiff() };
  setPianoActive(false);
  $('menu').classList.add('hidden');
  $('gameWrap').classList.remove('hidden');
  if (!game) createGame();
  else requestAnimationFrame(() => game.scale.refresh());
  runScene();
}

function exitToMenu() {
  stopAll();
  if (game) game.scene.stop('GameScene');
  $('result').classList.add('hidden');
  $('gameWrap').classList.add('hidden');
  $('menu').classList.remove('hidden');
  renderSongs();
  setPianoActive(mode === 'piano');
}

// ---------- Sonuç ekranı ----------
function starsFor(r) {
  if (r.endless) return r.score >= 200 ? 3 : r.score >= 100 ? 2 : r.score >= 40 ? 1 : 0;
  if (!r.won) return 0;
  return r.misses === 0 ? 3 : r.misses <= 2 ? 2 : 1;
}

function showResult(r) {
  const { song, diff } = current;
  const prev = getBest(song.id, diff.id);
  const isNew = r.score > prev;
  if (isNew) setBest(song.id, diff.id, r.score);

  const stars = starsFor(r);
  $('resStars').innerHTML = [0, 1, 2].map((i) => `<span class="${i < stars ? 'on' : ''}">★</span>`).join('');
  $('resTitle').textContent = r.won ? 'Tebrikler! 🎉' : r.endless ? 'Harika gidiyordun!' : 'Kaçırdın!';
  $('resSong').textContent = `${song.title} · ${diff.name}`;
  $('resNew').classList.toggle('hidden', !isNew || r.score === 0);
  $('resScore').textContent = r.score;
  $('resBest').textContent = Math.max(prev, r.score);
  $('resCombo').textContent = r.maxCombo;
  if (r.endless) {
    $('resExtraLabel').textContent = 'Mod';
    $('resExtra').textContent = 'Sonsuz';
  } else if (diff.noFail) {
    $('resExtraLabel').textContent = 'Kaçırılan';
    $('resExtra').textContent = r.misses;
  } else if (r.won) {
    $('resExtraLabel').textContent = 'Kalan can';
    $('resExtra').textContent = `${'♥'.repeat(r.livesLeft)}${'♡'.repeat(diff.lives - r.livesLeft)}`;
  } else {
    $('resExtraLabel').textContent = 'İlerleme';
    $('resExtra').textContent = `%${r.progress}`;
  }
  $('result').classList.remove('hidden');
}

$('resRetry').addEventListener('click', () => {
  unlockAudio();
  stopAll();
  current.diff = getDiff();
  runScene();
});
$('resMenu').addEventListener('click', exitToMenu);

// ---------- Lisanslar ----------
$('creditsBtn').addEventListener('click', () => $('credits').classList.remove('hidden'));
$('creditsClose').addEventListener('click', () => $('credits').classList.add('hidden'));

// ---------- Başlat ----------
loadPiano((p) => {
  $('loadState').textContent = p < 1 ? `Piyano yükleniyor %${Math.round(p * 100)}` : 'Salamander Piyano';
});
renderMute();
renderDiff();
renderSongs();
initPiano($('pianoPanel'));
setMode('tiles');
