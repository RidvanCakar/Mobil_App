// Oyun oturumu: Phaser oyununu bir kez oluşturur, şarkıları başlatır/bitirir.
// Menü ve turne ekranları buradan oyun başlatır; sonuç geri çağrıyla döner.
import Phaser from 'phaser';
import { GameScene } from '../game/GameScene.js';
import { RecordScene } from '../record/RecordScene.js';
import { unlockAudio, stopAll } from '../audio.js';

const $ = (id) => document.getElementById(id);
let game = null;
let active = null; // { params, onResult, onExit }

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
  game.scene.add('RecordScene', RecordScene, false);
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('test')) window.__game = game;
}

// Gizli kaptan (display:none) geri gelince Phaser tuvalin boyutunu 0 hesaplayabiliyor:
// görünür olduktan sonra birkaç kez yeniden ölç.
function refreshScale() {
  const fix = () => {
    game.scale.getParentBounds();
    game.scale.refresh();
  };
  fix();
  requestAnimationFrame(fix);
  setTimeout(fix, 120);
}

function run() {
  const { params, onResult } = active;
  game.scene.start(params.scene ?? 'GameScene', { ...params, onEnd: (r) => onResult(r), onExit: () => exitSession() });
}

/**
 * Bir şarkı başlatır.
 * @param params { song, diff, concert?, labels? } ya da Rekor için { scene: 'RecordScene', mode, best }
 * @param handlers { onResult(result), onExit() }
 */
export function startSession(params, { onResult, onExit }) {
  unlockAudio(); // iPhone'da ses ancak dokunuşla açılır
  active = { params, onResult, onExit };
  $('menu').classList.add('hidden');
  $('gameWrap').classList.remove('hidden');
  if (!game) createGame();
  else refreshScale();
  run();
}

/** Aynı oyunu yeniden başlatır; `patch` değişen parametreleri verir (ör. yeni rekor) */
export function retrySession(patch) {
  if (!active) return;
  active.params = { ...active.params, ...patch };
  unlockAudio();
  stopAll();
  run();
}

export function exitSession() {
  stopAll();
  if (game) ['GameScene', 'RecordScene'].forEach((k) => game.scene.stop(k));
  $('gameWrap').classList.add('hidden');
  $('menu').classList.remove('hidden');
  const cb = active?.onExit;
  active = null;
  cb?.();
}

export const sessionParams = () => active?.params ?? null;
