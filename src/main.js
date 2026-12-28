// Giriş noktası: sekmeler (Turne | Şarkılar | Piyano | Rekor), ses ve ayarlar düğmesi, lisanslar.
// Ekranlar ui/ altında, oyun oturumu app/session.js içinde.
import './style.css';
import { unlockAudio, isMuted, setMuted, loadPiano } from './audio.js';
import { initPiano, setPianoActive } from './piano.js';
import { load, save } from './storage.js';
import { mountTour } from './ui/tourView.js';
import { mountFreePlay } from './ui/freePlay.js';
import { mountRecord } from './ui/recordView.js';
import { mountSettings } from './ui/settingsView.js';
import { $ } from './ui/dom.js';
import { initTheme } from './theme.js';
import { setting, onSetting } from './settings.js';
import { T, translatePage } from './i18n.js';

initTheme();
translatePage();
const applyCalm = () => document.documentElement.classList.toggle('calm', setting('calm'));
applyCalm();
onSetting((k) => k === 'calm' && applyCalm());

const ICON_SOUND = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke-width="2" stroke-linecap="round"/></svg>`;
const ICON_MUTE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="m16 9 6 6m0-6-6 6" fill="none" stroke-width="2" stroke-linecap="round"/></svg>`;

const PANELS = { tour: 'tourPanel', tiles: 'tilesPanel', piano: 'pianoPanel', record: 'recordPanel' };
const FOOT = {
  tour: 'Durağa dokun · konserde seyirciyi coşkulu tut',
  tiles: 'Şeritlere dokun veya D F J K tuşları',
  piano: 'Tuşlara dokun veya klavyeyle çal',
  record: 'Karolara dokun veya D F J K tuşları',
};

function renderMute() {
  $('muteBtn').innerHTML = isMuted() ? ICON_MUTE : ICON_SOUND;
  $('muteBtn').classList.toggle('off', isMuted());
}
$('muteBtn').addEventListener('click', () => {
  unlockAudio();
  setMuted(!isMuted());
  renderMute();
});

function setMode(m) {
  if (!PANELS[m]) m = 'tour';
  save('mode', m);
  document.querySelectorAll('.tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.mode === m);
    t.setAttribute('aria-selected', String(t.dataset.mode === m));
  });
  for (const [k, id] of Object.entries(PANELS)) $(id).classList.toggle('hidden', k !== m);
  $('footLeft').textContent = T(FOOT[m]);
  setPianoActive(m === 'piano');
}
document.querySelectorAll('.tab').forEach((tab) => tab.addEventListener('click', () => setMode(tab.dataset.mode)));

$('creditsBtn').addEventListener('click', () => $('credits').classList.remove('hidden'));
$('creditsClose').addEventListener('click', () => $('credits').classList.add('hidden'));

// Oyundan menüye dönüşte piyano klavyesi yeniden etkinleşsin
new MutationObserver(() => {
  if (!$('menu').classList.contains('hidden')) setPianoActive(load('mode', 'tour') === 'piano');
  else setPianoActive(false);
}).observe($('menu'), { attributes: true, attributeFilter: ['class'] });

loadPiano((p) => {
  $('loadState').textContent = p < 1 ? T('Piyano yükleniyor %{p}', { p: Math.round(p * 100) }) : T('Salamander Piyano');
});
renderMute();
mountSettings({ onMute: renderMute });
mountTour($('tourPanel'));
mountFreePlay();
initPiano($('pianoPanel'));
mountRecord($('recordPanel'));
setMode(load('mode', 'tour'));
