// Nota adı <-> MIDI numarası <-> frekans dönüşümleri
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const TR_NAMES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

export function noteToMidi(name) {
  const m = /^([A-G]#?)(\d)$/.exec(name);
  if (!m) throw new Error(`Geçersiz nota: ${name}`);
  return NAMES.indexOf(m[1]) + (Number(m[2]) + 1) * 12;
}

export const midiToFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
export const noteToFreq = (name) => midiToFreq(noteToMidi(name));
export const midiToName = (midi) => NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
export const midiToTurkish = (midi) => TR_NAMES[midi % 12];
