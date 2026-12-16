// Tarayıcı hafızası (bazı ortamlarda kapalı olabilir, o yüzden try/catch)
export function load(key, fallback = null) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* yoksay */
  }
}

export const getBest = (songId, diffId) => load(`best:${songId}:${diffId}`, 0);
export const setBest = (songId, diffId, score) => save(`best:${songId}:${diffId}`, score);
