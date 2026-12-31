import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

// The file for a <script> tag, with its settings as attributes
const { outputFiles } = await build({ entryPoints: ['src/auto.js'], bundle: true, format: 'iife', write: false });

async function open(text, attributes, before = '') {
  const { window } = new JSDOM(`<!doctype html><html lang="ru"><body><p>${text}</p><script>${before}</script><script ${attributes}>${outputFiles[0].text}</script></body></html>`, {
    url: 'https://example.uz/',
    runScripts: 'dangerously',
  });
  await new Promise((resolve) => window.addEventListener('load', resolve));
  return { window, text: window.document.querySelector('p').textContent, corner: window.document.querySelector('[data-floating]')?.dataset.floating };
}

test('reads its attributes', async () => {
  const page = await open('Bahor Studio, Choʻqqi sharhi', 'data-keep="Bahor Studio, Choʻqqi" data-initial="cyrillic" data-position="right" data-any-lang');
  assert.equal(page.text, 'Bahor Studio, Choʻqqi шарҳи');
  assert.equal(page.corner, 'right');
  assert.equal((await open('Olma', 'data-from="latin2026" data-any-lang')).window.uchAlifbo.alphabet, 'latin2026');
});

test('takes options from the page, and attributes win', async () => {
  const options = `window.uchAlifboOptions = { keep: ['Bahor'], initial: 'latin2026', anyLang: true }`;
  assert.equal((await open('Bahor sharhi', '', options)).text, 'Bahor şarhi');
  assert.equal((await open('Bahor sharhi', 'data-initial="cyrillic"', options)).text, 'Bahor шарҳи');
});
