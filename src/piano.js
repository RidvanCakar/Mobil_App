// Kuyruklu Piyano: serbest çalma modu
import { playMidi, unlockAudio } from './audio.js';
import { midiToName, midiToTurkish } from './notes.js';
import { T } from './i18n.js';

// Görünen tuşlar: Do'dan bir sonraki oktavın Mi'sine kadar (10 beyaz, 7 siyah)
const WHITE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
const BLACK = [
  { off: 1, after: 0 },
  { off: 3, after: 1 },
  { off: 6, after: 3 },
  { off: 8, after: 4 },
  { off: 10, after: 5 },
  { off: 13, after: 7 },
  { off: 15, after: 8 },
];

// Bilgisayar klavyesi (fiziksel tuş konumu)
const KEYMAP = {
  KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8,
  KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16,
};

const MIN_OCT = 2;
const MAX_OCT = 6;

let octave = 4;
let active = false;
let keysEl, octLabel, nowTr, nowEn;
const pointers = new Map(); // pointerId -> tuş elemanı
const heldKeys = new Map(); // klavye kodu -> tuş elemanı

export function setPianoActive(v) {
  active = v;
}

export function initPiano(container) {
  container.innerHTML = `
    <div class="section-head">
      <h2>${T('SERBEST ÇALIŞ')}</h2>
      <span class="hint">${T('Birden fazla parmakla akor basabilirsin')}</span>
    </div>
    <div class="piano-now">
      <div class="now-tr">—</div>
      <div class="now-en">${T('Bir tuşa dokun')}</div>
    </div>
    <div class="octave">
      <button class="oct-btn" data-d="-1" aria-label="${T('Oktav aşağı')}">◀</button>
      <span class="oct-label"></span>
      <button class="oct-btn" data-d="1" aria-label="${T('Oktav yukarı')}">▶</button>
    </div>
    <div class="keys"></div>
    <p class="piano-tip">${T('Bilgisayarda: <b>A S D F G H J K L Ş</b> beyaz, <b>W E T Y U O P</b> siyah tuşlar · <b>Z / X</b> oktav')}</p>
  `;
  keysEl = container.querySelector('.keys');
  octLabel = container.querySelector('.oct-label');
  nowTr = container.querySelector('.now-tr');
  nowEn = container.querySelector('.now-en');

  container.querySelectorAll('.oct-btn').forEach((b) =>
    b.addEventListener('click', () => changeOctave(Number(b.dataset.d)))
  );

  renderKeys();
  bindPointer();
  bindKeyboard();
}

function changeOctave(d) {
  octave = Math.max(MIN_OCT, Math.min(MAX_OCT, octave + d));
  renderKeys();
}

function renderKeys() {
  octLabel.textContent = `${T('Oktav')} ${octave}`;
  const base = (octave + 1) * 12;
  let html = '';
  WHITE.forEach((off) => {
    const midi = base + off;
    const label = midi % 12 === 0 ? `Do${Math.floor(midi / 12) - 1}` : midiToTurkish(midi);
    html += `<div class="key white" data-off="${off}"><span>${label}</span></div>`;
  });
  BLACK.forEach(({ off, after }) => {
    const left = ((after + 1) / WHITE.length) * 100;
    html += `<div class="key black" data-off="${off}" style="left:calc(${left}% - 3.6%)"></div>`;
  });
  keysEl.innerHTML = html;
}

const voices = new Map(); // pointerId veya klavye kodu -> çalan ses

function playKey(el) {
  const midi = (octave + 1) * 12 + Number(el.dataset.off);
  unlockAudio();
  nowTr.textContent = midiToTurkish(midi);
  nowEn.textContent = midiToName(midi);
  return playMidi(midi, 0.8);
}

function press(el, id) {
  pointers.set(id, el);
  el.classList.add('down');
  voices.set(id, playKey(el));
}

function release(id) {
  const el = pointers.get(id);
  pointers.delete(id);
  voices.get(id)?.release();
  voices.delete(id);
  if (el && ![...pointers.values()].includes(el)) el.classList.remove('down');
}

function bindPointer() {
  keysEl.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.key');
    if (!el) return;
    e.preventDefault();
    // Parmağı kaydırınca diğer tuşlara geçebilmek için yakalamayı bırak
    if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId);
    press(el, e.pointerId);
  });
  keysEl.addEventListener('pointerover', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const el = e.target.closest('.key');
    if (!el || pointers.get(e.pointerId) === el) return;
    release(e.pointerId);
    press(el, e.pointerId);
  });
  const end = (e) => release(e.pointerId);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  keysEl.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') release(e.pointerId);
  });
}

function bindKeyboard() {
  window.addEventListener('keydown', (e) => {
    if (!active || e.repeat) return;
    if (e.code === 'KeyZ') return changeOctave(-1);
    if (e.code === 'KeyX') return changeOctave(1);
    if (!(e.code in KEYMAP)) return;
    const el = keysEl.querySelector(`.key[data-off="${KEYMAP[e.code]}"]`);
    if (!el) return;
    heldKeys.set(e.code, el);
    el.classList.add('down');
    voices.set(e.code, playKey(el));
  });
  window.addEventListener('keyup', (e) => {
    const el = heldKeys.get(e.code);
    if (!el) return;
    heldKeys.delete(e.code);
    voices.get(e.code)?.release();
    voices.delete(e.code);
    el.classList.remove('down');
  });
}
