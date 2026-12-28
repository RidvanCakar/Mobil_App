// Ayarlar ekranı: profil, ses, titreşim, görünüm, dil, veriler, hakkında
import { setting, setSetting, resetProgress } from '../settings.js';
import { THEMES } from '../theme.js';
import { LANGS, T } from '../i18n.js';
import { canVibrate, buzz } from '../haptics.js';
import { playMidi, unlockAudio, isMuted, setMuted } from '../audio.js';
import { applause } from '../crowdAudio.js';
import { TOURS } from '../tour/cities.js';
import { totals } from '../tour/progress.js';
import { loadProgress } from '../tour/store.js';
import { loadRecords, medalCount } from '../record/store.js';
import { MODES } from '../record/modes.js';
import { toast } from './toast.js';
import { $, esc } from './dom.js';

const AVATARS = ['🎹', '🎻', '🪕', '🥁', '🎺', '🎷', '🎸', '🎤', '🦉', '🦊', '🐈', '🌙'];
const VERSION = __APP_VERSION__;
let onMuteChange = () => {};
let confirmReset = false;
let opener = null;

function stats() {
  const all = TOURS.map((t) => totals(loadProgress(t.id), t));
  return [
    [`${all[0].citiesCleared}/${all[0].cities}`, T('İl')],
    [all.reduce((n, t) => n + t.stars, 0), T('Yıldız')],
    [`${medalCount(loadRecords())}/${MODES.length * 3}`, T('Madalya')],
  ];
}

const toggle = (key, label, sub, on, disabled = false) => `
  <label class="set-row ${disabled ? 'off' : ''}">
    <span class="set-text"><b>${label}</b><small>${sub}</small></span>
    <input type="checkbox" class="switch" data-key="${key}" ${on ? 'checked' : ''} ${disabled ? 'disabled' : ''}/>
  </label>`;
const slider = (key, label) => `
  <label class="set-row col">
    <span class="set-text"><b>${label}</b><output data-out="${key}">${T('%{p}', { p: setting(key) })}</output></span>
    <input type="range" min="0" max="100" step="5" value="${setting(key)}" data-key="${key}" style="--v:${setting(key)}%"/>
  </label>`;

function render() {
  const vib = canVibrate();
  $('setBody').innerHTML = `
    <section>
      <h3>${T('PROFİL')}</h3>
      <div class="set-card">
        <div class="profile">
          <div class="avatar" id="setAvatar">${esc(setting('avatar'))}</div>
          <label class="name-field"><small>${T('Sahne adın')}</small>
            <input id="setName" type="text" maxlength="16" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="${T('Adını yaz')}" value="${esc(setting('name'))}"/></label>
        </div>
        <div class="avatars" role="radiogroup" aria-label="${T('Profil simgesi')}">
          ${AVATARS.map((a) => `<button role="radio" aria-checked="${a === setting('avatar')}" data-avatar="${a}">${a}</button>`).join('')}
        </div>
        <div class="set-stats">${stats().map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
        <p class="set-note">${T('Profilin yalnızca bu cihazda durur, hesap gerekmez.')}</p>
      </div>
    </section>
    <section>
      <h3>${T('SES VE TİTREŞİM')}</h3>
      <div class="set-card">
        ${toggle('sound', T('Ses'), T('Oyunun bütün sesleri'), !isMuted())}
        ${slider('piano', T('Piyano'))}
        ${slider('crowd', T('Seyirci'))}
        <p class="set-note">${T('Şarkı çalarken yalnızca piyanoyu duymak için seyirciyi sıfıra indir.')}</p>
        ${toggle('vibrate', T('Titreşim'), vib ? T('Dokunuşta ve hatada') : T('Bu cihaz desteklemiyor'), vib && setting('vibrate'), !vib)}
      </div>
    </section>
    <section>
      <h3>${T('GÖRÜNÜM')}</h3>
      <div class="set-card">
        <div class="themes" role="radiogroup" aria-label="${T('Tema')}">
          ${THEMES.map(
            (t) => `<button role="radio" aria-checked="${t.id === setting('theme')}" data-theme-id="${t.id}">
              <span class="swatch" style="background:${t.swatch[0]}"><i style="background:${t.swatch[1]};border-color:${t.swatch[2]}"></i><i style="background:${t.swatch[2]}"></i></span>${T(t.name)}</button>`
          ).join('')}
        </div>
        ${toggle('calm', T('Sakin görüntü'), T('Sarsıntı ve parlamaları azaltır'), setting('calm'))}
      </div>
    </section>
    <section>
      <h3>${T('DİL')}</h3>
      <div class="set-card">
        <div class="segment" role="radiogroup" aria-label="${T('Dil')}">
          ${LANGS.map((l) => `<button role="radio" lang="${l.id}" aria-checked="${l.id === setting('lang')}" data-lang="${l.id}">${l.name}</button>`).join('')}
        </div>
      </div>
    </section>
    <section>
      <h3>${T('VERİLER')}</h3>
      <div class="set-card">
        <button class="set-row link ${confirmReset ? 'danger' : ''}" id="setReset">
          <span class="set-text"><b>${confirmReset ? T('Emin misin? Silmek için tekrar dokun') : T('İlerlemeyi sıfırla')}</b>
          <small>${T('Turneler, yıldızlar ve rekorlar silinir, geri alınamaz.')}</small></span>
        </button>
      </div>
    </section>
    <section>
      <h3>${T('HAKKINDA')}</h3>
      <div class="set-card">
        <a class="set-row link" href="https://www.instagram.com/ridegogames" target="_blank" rel="noopener"><span class="set-text"><b>Instagram</b><small>@ridegogames</small></span><span class="chev">›</span></a>
        <button class="set-row link" id="setLicenses"><span class="set-text"><b>${T('Lisanslar')}</b><small>${T('Sesler, notalar ve harita')}</small></span><span class="chev">›</span></button>
        <div class="set-row"><span class="set-text"><b>${T('Sürüm')}</b></span><span class="muted">${VERSION}</span></div>
      </div>
      <p class="set-foot">Ridego Games</p>
    </section>`;
  bind();
}

function bind() {
  const body = $('setBody');
  const name = $('setName');
  name.addEventListener('change', () => {
    setSetting('name', name.value);
    name.value = setting('name');
  });
  name.addEventListener('keydown', (e) => e.key === 'Enter' && name.blur());

  const radio = (attr, fn) =>
    body.querySelectorAll(`[${attr}]`).forEach((b) =>
      b.addEventListener('click', () => {
        body.querySelectorAll(`[${attr}]`).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        fn(b.getAttribute(attr));
      })
    );
  radio('data-avatar', (a) => {
    setSetting('avatar', a);
    $('setAvatar').textContent = a;
  });
  radio('data-theme-id', (t) => setSetting('theme', t));
  radio('data-lang', (l) => {
    if (l === setting('lang')) return;
    commitName();
    setSetting('lang', l);
    // Bütün ekranlar yeni dille baştan kurulsun, oyuncu ayarlarda kalsın
    sessionStorage.setItem('openSettings', '1');
    location.reload();
  });

  body.querySelectorAll('.switch').forEach((s) =>
    s.addEventListener('change', () => {
      if (s.dataset.key === 'sound') {
        unlockAudio();
        setMuted(!s.checked);
        onMuteChange();
        return;
      }
      setSetting(s.dataset.key, s.checked);
      if (s.dataset.key === 'vibrate' && s.checked) buzz('miss');
    })
  );
  body.querySelectorAll('input[type=range]').forEach((r) => {
    const key = r.dataset.key;
    r.addEventListener('input', () => {
      r.style.setProperty('--v', `${r.value}%`);
      body.querySelector(`[data-out="${key}"]`).textContent = T('%{p}', { p: r.value });
      setSetting(key, Number(r.value));
    });
    // Bırakınca yeni seviyeyi duyur
    r.addEventListener('change', () => {
      unlockAudio();
      if (key === 'piano') playMidi(69, 0.8, 0.8);
      else applause(0.7, 1, 16);
    });
  });

  $('setReset').addEventListener('click', () => {
    if (!confirmReset) {
      confirmReset = true;
      render();
      $('setReset').focus();
      return;
    }
    resetProgress();
    sessionStorage.setItem('toast', T('İlerleme sıfırlandı'));
    location.reload();
  });
  $('setLicenses').addEventListener('click', () => $('credits').classList.remove('hidden'));
}

const commitName = () => $('setName') && setSetting('name', $('setName').value);

export function openSettings() {
  confirmReset = false;
  opener = document.activeElement;
  render();
  $('settings').classList.remove('hidden');
  $('setBody').scrollTop = 0;
}
export function closeSettings() {
  commitName();
  $('settings').classList.add('hidden');
  opener?.focus?.();
}

export function mountSettings({ onMute }) {
  onMuteChange = onMute;
  $('settingsBtn').addEventListener('click', openSettings);
  $('setClose').addEventListener('click', closeSettings);
  if (sessionStorage.getItem('openSettings')) {
    sessionStorage.removeItem('openSettings');
    openSettings();
  }
  const msg = sessionStorage.getItem('toast');
  if (msg) {
    sessionStorage.removeItem('toast');
    toast(msg);
  }
}
