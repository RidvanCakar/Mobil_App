// Sonuç penceresi: serbest mod ve konser modu için ortak
import { retrySession, exitSession } from '../app/session.js';
import { countUp, tl, num } from './format.js';
import { levelProgress } from '../career/fame.js';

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
  renderCareer(view.career);
  $('resMenu').textContent = view.backLabel ?? 'Menüye Dön';
  $('result').classList.remove('hidden');
}

/** Konser kariyer özeti: ün ve bilet geliri sayarak artar, seviye çubuğu dolar */
function renderCareer(k) {
  const box = $('resCareer');
  if (!k) {
    box.classList.add('hidden');
    return;
  }
  const p0 = levelProgress(k.fameFrom);
  const p1 = levelProgress(k.fameTo);
  const sameLevel = p0.level.id === p1.level.id;
  box.innerHTML = `
    <div class="rc-row">
      <div class="rc-label"><b>Ün</b><small>${k.fameNote}</small></div>
      <div class="rc-val fame" id="rcFame">+0</div>
    </div>
    <div class="rc-row">
      <div class="rc-label"><b>Bilet geliri</b><small>${k.incomeNote}</small></div>
      <div class="rc-val money" id="rcMoney">+0 ₺</div>
    </div>
    <div class="rc-level">
      <span>${p1.level.icon} ${p1.level.name}</span>
      <span>${p1.next ? `${num(k.fameTo)} / ${num(p1.next.fame)} ün` : 'En üst seviye'}</span>
    </div>
    <div class="rc-track"><i id="rcFill" style="width:${Math.round((sameLevel ? p0.pct : 0) * 100)}%"></i></div>`;
  box.classList.remove('hidden');
  countUp($('rcFame'), k.fameGain, { prefix: '+', ms: 900 });
  countUp($('rcMoney'), k.income, { fmt: (n) => tl(n), prefix: '+', ms: 1100 });
  requestAnimationFrame(() => requestAnimationFrame(() => ($('rcFill').style.width = `${Math.round(p1.pct * 100)}%`)));
}
