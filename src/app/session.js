// Oyun oturumu: Phaser oyununu bir kez oluşturur, şarkıları başlatır/bitirir.
// Menü ve turne ekranları buradan oyun başlatır; sonuç geri çağrıyla döner.
import Phaser from 'phaser';
import { GameScene } from '../game/GameScene.js';
import { unlockAudio, stopAll } from '../audio.js';
import { equippedLook } from './careerState.js';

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
  game.scene.start('GameScene', { ...params, onEnd: (r) => onResult(r), onExit: () => exitSession() });
}

/**
 * Bir şarkı başlatır.
 * @param params { song, diff, concert?, labels? }
 * @param handlers { onResult(result), onExit() }
 */
export function startSession(params, { onResult, onExit }) {
  unlockAudio(); // iPhone'da ses ancak dokunuşla açılır
  // Mağazada seçilen piyano görünümü ve sahne ışığı her oyuna eklenir
  active = { params: { ...equippedLook(), ...params }, onResult, onExit };
  $('menu').classList.add('hidden');
  $('gameWrap').classList.remove('hidden');
  if (!game) createGame();
  else refreshScale();
  run();
}

export function retrySession() {
  if (!active) return;
  unlockAudio();
  stopAll();
  run();
}

export function exitSession() {
  stopAll();
  if (game) game.scene.stop('GameScene');
  $('gameWrap').classList.add('hidden');
  $('menu').classList.remove('hidden');
  const cb = active?.onExit;
  active = null;
  cb?.();
}

export const sessionParams = () => active?.params ?? null;
