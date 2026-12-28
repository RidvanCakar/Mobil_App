// Seyirci sesleri: alkış, ıslık, "oooh", homurtu. Tamamen WebAudio ile üretilir (ses dosyası yok).
import { getAudioOut, level } from './audio.js';
import { setting } from './settings.js';

const BUS = 0.55; // seyirci piyanonun önüne geçmesin

let noiseBuf = null;
let bus = null;

function setup() {
  if (setting('crowd') === 0) return null;
  const out = getAudioOut();
  if (!out) return null;
  const { ctx, master } = out;
  if (!noiseBuf || noiseBuf.sampleRate !== ctx.sampleRate) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (!bus || bus.context !== ctx) {
    bus = ctx.createGain();
    bus.connect(master);
  }
  bus.gain.value = BUS * level('crowd');
  return ctx;
}

function noise(ctx, when, dur, { type = 'bandpass', freq = 1500, q = 1.2, gain = 0.3, attack = 0.002, release } = {}) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(gain, when + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, when + (release ?? dur));
  src.connect(f).connect(g).connect(bus);
  src.start(when, Math.random() * 1.5);
  src.stop(when + dur + 0.05);
}

/** Alkış: rastgele zamanlanmış el çırpmaları. intensity 0–1, kişi sayısıyla ölçeklenir. */
export function applause(intensity = 0.5, duration = 1.6, people = 12) {
  const ctx = setup();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  const density = Math.min(60, 6 + people * 1.2) * (0.4 + intensity); // saniyedeki çırpma
  const n = Math.round(density * duration);
  for (let i = 0; i < n; i++) {
    const t = now + Math.random() * duration;
    const fade = 1 - Math.max(0, (t - now) / duration - 0.6) / 0.4; // sona doğru azalır
    noise(ctx, t, 0.03, { freq: 900 + Math.random() * 1800, q: 1.5, gain: (0.05 + Math.random() * 0.08) * fade * (0.5 + intensity), release: 0.025 + Math.random() * 0.02 });
  }
  // kalabalık uğultusu
  noise(ctx, now, duration, { type: 'lowpass', freq: 900, q: 0.5, gain: 0.03 * intensity, attack: 0.15, release: duration });
}

/** Islık: yükselen tiz ses */
export function whistle(when = 0) {
  const ctx = setup();
  if (!ctx) return;
  const t = ctx.currentTime + 0.02 + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(1600 + Math.random() * 300, t);
  o.frequency.exponentialRampToValueAtTime(2600 + Math.random() * 300, t + 0.22);
  o.frequency.exponentialRampToValueAtTime(2100, t + 0.45);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.06, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + 0.55);
}

/** Coşkulu "yeee": birkaç sesli, ünlü harf benzeri filtrelenmiş testere dalgası */
export function cheer(level = 1) {
  const ctx = setup();
  if (!ctx) return;
  const t0 = ctx.currentTime + 0.02;
  const voices = 3 + Math.min(5, level * 2);
  for (let i = 0; i < voices; i++) {
    const t = t0 + Math.random() * 0.15;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    const base = 220 + Math.random() * 180;
    o.frequency.setValueAtTime(base, t);
    o.frequency.linearRampToValueAtTime(base * 1.35, t + 0.25);
    o.frequency.linearRampToValueAtTime(base * 1.2, t + 0.9);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 700 + Math.random() * 400;
    f.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.035, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
    o.connect(f).connect(g).connect(bus);
    o.start(t);
    o.stop(t + 1);
  }
  applause(Math.min(1, 0.4 + level * 0.2), 1.4 + level * 0.3, 10 + level * 6);
  if (level >= 2) whistle(0.1);
  if (level >= 3) whistle(0.35);
}

/** Hayal kırıklığı "ooooh"/homurtu: aşağı kayan alçak sesler */
export function murmur(strength = 1) {
  const ctx = setup();
  if (!ctx) return;
  const t0 = ctx.currentTime + 0.02;
  const voices = 2 + Math.round(strength * 3);
  for (let i = 0; i < voices; i++) {
    const t = t0 + Math.random() * 0.12;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    const base = 150 + Math.random() * 80;
    o.frequency.setValueAtTime(base * 1.15, t);
    o.frequency.exponentialRampToValueAtTime(base * 0.85, t + 0.7);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.03 * strength, t + 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
    o.connect(f).connect(g).connect(bus);
    o.start(t);
    o.stop(t + 0.8);
  }
}

/** Seyirci salonu terk ediyor: uzun homurtu + dağınık birkaç alkış */
export function walkout() {
  murmur(1.6);
  setTimeout(() => murmur(1.2), 450);
}

/** Konser sonu alkışı: doluluk oranına göre */
export function finale(attendance = 1, people = 20, ovation = false) {
  applause(0.4 + attendance * 0.6, ovation ? 4 : 2.8, people * attendance);
  if (ovation) {
    cheer(3);
    setTimeout(() => cheer(2), 900);
  }
}
