// Menünün üstündeki ince kariyer şeridi: seviye, ün ilerlemesi, para.
import { getCareer, onCareer } from '../app/careerState.js';
import { levelProgress } from '../career/fame.js';
import { LEVELS } from '../career/config.js';
import { tl, num, esc } from './format.js';

const $ = (id) => document.getElementById(id);

function render(c) {
  const p = levelProgress(c.fame);
  $('careerBar').innerHTML = `
    <button class="cb-level" id="cbLevel" aria-label="Kariyer ayrıntıları">
      <span class="cb-icon">${p.level.icon}</span>
      <span class="cb-text">
        <b>${esc(p.level.name)}</b>
        <span class="cb-track"><span class="cb-fill" style="width:${Math.round(p.pct * 100)}%"></span></span>
        <small>${p.next ? `${num(c.fame)} / ${num(p.next.fame)} ün` : `${num(c.fame)} ün · en üst seviye`}</small>
      </span>
    </button>
    <div class="cb-money" title="Bilet geliri">${tl(c.money)}</div>`;
  $('cbLevel').addEventListener('click', openLadder);
}

function openLadder() {
  const c = getCareer();
  const cur = levelProgress(c.fame).level;
  $('ladderBody').innerHTML = LEVELS.map((l) => {
    const state = c.fame >= l.fame ? (l.id === cur.id ? 'cur' : 'done') : 'todo';
    return `
      <div class="ladder-row ${state}">
        <span class="lr-icon">${l.icon}</span>
        <span class="lr-name">${esc(l.name)}</span>
        <span class="lr-meta">${l.fame ? `${num(l.fame)} ün` : 'Başlangıç'} · bilet ${tl(l.ticket)}</span>
      </div>`;
  }).join('');
  $('ladderStats').innerHTML = `
    <div><b>${num(c.concerts)}</b><span>Konser</span></div>
    <div><b>${tl(c.earned)}</b><span>Toplam kazanç</span></div>
    <div><b>${num(c.fame)}</b><span>Ün</span></div>`;
  $('ladder').classList.remove('hidden');
}

export function mountCareerBar() {
  render(getCareer());
  onCareer(render);
  $('ladderClose').addEventListener('click', () => $('ladder').classList.add('hidden'));
}
