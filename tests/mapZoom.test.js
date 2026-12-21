import test from 'node:test';
import assert from 'node:assert/strict';
import { clampView, zoomAt } from '../src/ui/mapZoom.js';

const base = { x: 0, y: 0, w: 1000, h: 500 };

test('yakınlaştırma sınırlar içinde kalır', () => {
  const v = zoomAt(base, 100, 0.5, 0.5, base, 5);
  assert.equal(v.w, 200);
  assert.equal(v.h, 100);
  assert.equal(v.x, 400);
  const out = zoomAt(v, 0.01, 0.5, 0.5, base, 5);
  assert.deepEqual(out, base);
});

test('odak noktası yerinde kalır', () => {
  const v = zoomAt(base, 2, 0.25, 0.5, base, 5);
  assert.equal(v.x + 0.25 * v.w, 250);
});

test('kaydırma haritanın dışına çıkamaz', () => {
  const v = clampView({ x: -300, y: 900, w: 200, h: 100 }, base, 5);
  assert.equal(v.x, 0);
  assert.equal(v.y, 400);
});
