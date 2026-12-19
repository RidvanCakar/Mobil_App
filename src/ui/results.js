// Sonuç penceresi: serbest mod ve konser modu için ortak
import { retrySession, exitSession } from '../app/session.js';

const $ = (id) => document.getElementById(id);
let onBack = null;

$('resRetry').addEventListener('click', () => {
  $('result').classList.add('hidden');
  retrySession();
});
$('resMenu').addEventListener('click', () => {
  $('result').classList.add('hidden');
  exitSession();
  onBack?.();
});

function stars(n) {
  $('resStars').innerHTML = [0, 1, 2].map((i) => `<span class="${i < n ? 'on' : ''}">★</span>`).join('');
}

/**
 * @param view { title, subtitle, stars, stats: [[etiket, değer] x4], isNew, notes: [metin], backLabel }
 */
export function showResult(view, back) {
  onBack = back;
  stars(view.stars);
  $('resTitle').textContent = view.title;
  $('resSong').textContent = view.subtitle;
  $('resNew').classList.toggle('hidden', !view.isNew);
  const ids = [['resScoreLabel', 'resScore'], ['resBestLabel', 'resBest'], ['resComboLabel', 'resCombo'], ['resExtraLabel', 'resExtra']];
  view.stats.forEach(([label, value], i) => {
    $(ids[i][0]).textContent = label;
    $(ids[i][1]).textContent = value;
  });
  const notes = $('resNotes');
  notes.innerHTML = (view.notes ?? []).map((n) => `<div class="res-note">${n}</div>`).join('');
  notes.classList.toggle('hidden', !view.notes?.length);
  $('resMenu').textContent = view.backLabel ?? 'Menüye Dön';
  $('result').classList.remove('hidden');
}
