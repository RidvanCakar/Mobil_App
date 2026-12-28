// Temalar: menü renkleri style.css'te [data-theme] ile, oyun (Phaser) renkleri burada.
import { setting, onSetting } from './settings.js';

const css = (n) => '#' + n.toString(16).padStart(6, '0');
const palette = (p) => ({ ...p, accentCss: css(p.accent), textCss: css(p.text), softCss: css(p.soft) });

export const THEMES = [
  {
    id: 'gece',
    name: 'Gece',
    swatch: ['#0b0c10', '#1d2230', '#e8c26a'],
    game: palette({ bg1: 0x10121a, bg2: 0x07080c, line: 0x222633, tile: 0x1d2230, accent: 0xe8c26a, text: 0xf4f1ea, soft: 0x9a9fb2, hud: 0x07080c, btn: 0x151821, btnLine: 0x2c3140, hold: 0x2a2414 }),
  },
  {
    id: 'gunduz',
    name: 'Gündüz',
    swatch: ['#f5f0e5', '#262b3a', '#a87412'],
    game: palette({ bg1: 0xfbf7ee, bg2: 0xeee6d4, line: 0xd5cab2, tile: 0x262b3a, accent: 0xb07c1a, text: 0x2a2620, soft: 0x6f6757, hud: 0xfbf7ee, btn: 0xffffff, btnLine: 0xd5cab2, hold: 0x5a4a28 }),
  },
  {
    id: 'kadife',
    name: 'Kadife',
    swatch: ['#170a0d', '#4a1822', '#f0c987'],
    game: palette({ bg1: 0x260f15, bg2: 0x100508, line: 0x3d1a22, tile: 0x4a1822, accent: 0xf0c987, text: 0xfaf0e6, soft: 0xc09a9c, hud: 0x100508, btn: 0x2c1118, btnLine: 0x552530, hold: 0x3a2618 }),
  },
  {
    id: 'bogaz',
    name: 'Boğaz',
    swatch: ['#06141c', '#123a4a', '#6fdccb'],
    game: palette({ bg1: 0x0b2430, bg2: 0x040e14, line: 0x17394a, tile: 0x123a4a, accent: 0x6fdccb, text: 0xeaf7f6, soft: 0x8fb3bd, hud: 0x040e14, btn: 0x0d2a37, btnLine: 0x1f4c5e, hold: 0x14463f }),
  },
];

export const currentTheme = () => THEMES.find((t) => t.id === setting('theme')) ?? THEMES[0];
export const gamePalette = () => currentTheme().game;

export function applyTheme() {
  const t = currentTheme();
  document.documentElement.dataset.theme = t.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.swatch[0]);
}
export function initTheme() {
  applyTheme();
  onSetting((k) => k === 'theme' && applyTheme());
}
