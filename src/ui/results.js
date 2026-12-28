// Sonuç penceresi: serbest mod ve konser modu için ortak
import { retrySession, exitSession } from '../app/session.js';
import { shareText } from '../share.js';
import { T } from '../i18n.js';
import { $ } from './dom.js';

let onBack = null;
let view = null;

$('resRetry').addEventListener('click', () => {
  $('result').classList.add('hidden');
  retrySession(view.retryParams);
});
$('resMenu').addEventListener('click', () => {
  $('result').classList.add('hidden');
  exitSession();
  onBack?.();
});

$('resShare').addEventListener('click', () => shareText(view.share));

function medals(n) {
  $('resStars').innerHTML = `<span class="medals big">${['bronze', 'silver', 'gold'].map((k, i) => `<i class="${k} ${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
}
function stars(n) {
  $('resStars').innerHTML = [0, 1, 2].map((i) => `<span class="${i < n ? 'on' : ''}">★</span>`).join('');
}

/**
 * @param v { title, subtitle, stars | medals, stats: [[etiket, değer] x4], isNew, notes: [metin],
 *            backLabel, retryLabel, retryParams, share }
 */
export function showResult(v, back) {
  view = v;
  onBack = back;
  if (view.medals === undefined) stars(view.stars);
  else medals(view.medals);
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
  $('resMenu').textContent = view.backLabel ?? T('Menüye Dön');
  $('resRetry').textContent = view.retryLabel ?? T('Tekrar Çal');
  $('resShare').classList.toggle('hidden', !view.share);
  $('result').classList.remove('hidden');
}
