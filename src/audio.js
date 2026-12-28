// Ses motoru: gerçek kuyruklu piyano kayıtları (Salamander Grand Piano, CC BY 3.0).
// Kayıtlar yüklenene kadar yedek olarak sentez ses kullanılır.
import { load, save } from './storage.js';
import { setting, onSetting } from './settings.js';

const SAMPLE_NOTES = ['C', 'Ds', 'Fs', 'A'];
const SAMPLE_PC = [0, 3, 6, 9];
const MIN_OCT = 1;
const MAX_OCT = 7;
const VOLUME = 0.85;

let ctx = null;
let master = null;
let pianoBus = null; // ayarlardaki piyano seviyesi
let muted = load('muted', false);
const buffers = new Map(); // midi -> AudioBuffer
let loadPromise = null;
let pending = []; // henüz başlamamış planlanmış sesler

/** Ayardaki 0-100 seviyesini kulağa doğal gelen kazanca çevirir */
export const level = (key) => (setting(key) / 100) ** 1.6;
onSetting((key) => {
  if (key === 'piano' && pianoBus) pianoBus.gain.setTargetAtTime(level('piano'), ctx.currentTime, 0.02);
});

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC({ latencyHint: 'interactive' });
  master = ctx.createGain();
  master.gain.value = muted ? 0 : VOLUME;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 3;
  master.connect(comp).connect(ctx.destination);
  pianoBus = ctx.createGain();
  pianoBus.gain.value = level('piano');
  pianoBus.connect(master);
  return ctx;
}

// Piyano kayıtlarını indir ve çöz. Uygulama açılır açılmaz çağrılır.
export function loadPiano(onProgress) {
  if (loadPromise) return loadPromise;
  if (!ensureContext()) return Promise.resolve();
  const list = [];
  for (let oct = MIN_OCT; oct <= MAX_OCT; oct++) {
    SAMPLE_NOTES.forEach((n, i) => list.push({ file: `${n}${oct}`, midi: (oct + 1) * 12 + SAMPLE_PC[i] }));
  }
  let done = 0;
  loadPromise = Promise.all(
    list.map(async ({ file, midi }) => {
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}piano/${file}.mp3`);
        const data = await res.arrayBuffer();
        const buf = await new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail));
        buffers.set(midi, buf);
      } catch (e) {
        console.warn('Piyano sesi yüklenemedi:', file, e);
      }
      done++;
      onProgress?.(done / list.length);
    })
  );
  return loadPromise;
}

export const pianoReady = () => buffers.size > 0;

export function unlockAudio() {
  if (!ensureContext()) return;
  if (ctx.state === 'suspended') ctx.resume();
}

export const isMuted = () => muted;

export function setMuted(value) {
  muted = value;
  save('muted', value);
  if (ctx && master) master.gain.setTargetAtTime(value ? 0 : VOLUME, ctx.currentTime, 0.02);
}

function nearestSample(midi) {
  let best = null;
  let bestDist = Infinity;
  for (const m of buffers.keys()) {
    const d = Math.abs(m - midi);
    if (d < bestDist) {
      best = m;
      bestDist = d;
    }
  }
  return best;
}

// Tek bir notayı belirtilen zamanda çal. dur: saniye (null = doğal sönüm)
function voice(midi, when, dur, velocity) {
  const sm = nearestSample(midi);
  const gain = ctx.createGain();
  gain.connect(pianoBus);
  const v = Math.max(0.05, Math.min(1, velocity));

  if (sm === null) {
    // Yedek: sentez ses
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const len = dur ?? 1.2;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.3 * v, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + len + 0.3);
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    osc.connect(gain);
    osc.start(when);
    osc.stop(when + len + 0.35);
    osc.gainNode = gain;
    return osc;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffers.get(sm);
  src.playbackRate.value = Math.pow(2, (midi - sm) / 12);
  src.connect(gain);
  const level = 0.25 + 0.75 * v * v;
  gain.gain.setValueAtTime(level, when);
  src.start(when);
  if (dur != null) {
    // Tuştan parmak kalkınca piyanodaki gibi kısa bir sönüm
    const release = 0.35;
    gain.gain.setValueAtTime(level, when + dur);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur + release);
    src.stop(when + dur + release + 0.05);
  } else {
    src.stop(when + 8);
  }
  src.gainNode = gain;
  return src;
}

/**
 * Bir karonun müzik parçasını çalar.
 * notes: [[midi, gecikme(vuruş), süre(vuruş), şiddet(0-1)], ...]
 * secPerBeat: bir vuruşun saniye cinsinden süresi (tempo ve zorluk hızına göre)
 * Dönen nesnenin release() metodu kalan notaları iptal eder, çalanı söndürür (uzun karo erken bırakılınca).
 */
export function playChunk(notes, secPerBeat) {
  if (!ctx || muted) return { release() {} };
  const now = ctx.currentTime + 0.005;
  // Oyuncu bir sonraki karoya erken bastıysa, önceki parçanın henüz çalmamış notalarını iptal et
  for (const p of pending) {
    if (p.when > now) {
      try {
        p.src.stop();
      } catch {
        /* zaten durmuş */
      }
    }
  }
  pending = [];
  const voices = [];
  for (const [midi, off, dur, vel] of notes) {
    const when = now + off * secPerBeat;
    const src = voice(midi, when, Math.max(0.12, dur * secPerBeat), vel);
    voices.push({ src, when });
    if (off > 0) pending.push({ src, when });
  }
  return {
    release() {
      const t = ctx.currentTime;
      for (const { src, when } of voices) {
        try {
          if (when > t) {
            src.stop();
            continue;
          }
          const g = src.gainNode.gain;
          if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t);
          else {
            const v = g.value;
            g.cancelScheduledValues(t);
            g.setValueAtTime(v, t);
          }
          g.setTargetAtTime(0, t, 0.07);
          src.stop(t + 0.45);
        } catch {
          /* zaten bitmiş */
        }
      }
    },
  };
}

// Serbest çalma: tuşa basılı tuttukça çalar, bırakınca söner. Dönen nesnenin release() metodunu çağır.
export function playMidi(midi, velocity = 0.75, dur = null) {
  if (!ctx || muted) return { release() {} };
  const src = voice(midi, ctx.currentTime + 0.002, dur, velocity);
  return {
    release() {
      const g = src.gainNode;
      if (!g) return;
      const t = ctx.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      try {
        src.stop(t + 0.45);
      } catch {
        /* yoksay */
      }
    },
  };
}

export function stopAll() {
  for (const p of pending) {
    try {
      p.src.stop();
    } catch {
      /* yoksay */
    }
  }
  pending = [];
}

/** Diğer ses modülleri (seyirci sesleri) için ortak ses bağlamı. Ses kapalıysa null. */
export function getAudioOut() {
  if (!ctx || muted) return null;
  return { ctx, master };
}
