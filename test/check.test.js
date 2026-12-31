import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { check } from '../cli/check.js';

const fixture = (name) => fileURLToPath(new URL(`fixtures/${name}`, import.meta.url));

for (const type of ['ttf', 'woff', 'woff2']) {
  test(`reads .${type}`, async () => {
    const { fonts } = await check(fixture(`no-latin-ext.${type}`));
    assert.deepEqual(fonts[0].missing.latin2026, ['Ğ', 'ğ', 'Ş', 'ş']);
    assert.equal(fonts[0].partial, false);
  });
}

test('a font with every letter passes', async () => {
  const { fonts } = await check(fixture('full-latin.woff2'));
  assert.deepEqual(fonts[0].missing.latin2026, []);
});

async function serve(t, pages) {
  const server = createServer(async (request, response) => {
    const page = pages[request.url];
    if (page !== undefined) return response.writeHead(200, { 'content-type': request.url.endsWith('.css') ? 'text/css' : 'text/html' }).end(page);
    try {
      response.end(await readFile(fixture(request.url.split('/').at(-1))));
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  return `http://127.0.0.1:${server.address().port}/`;
}

const face = (family, file, more = '') => `@font-face{font-family:${family};src:local("x"),url(${file}) format("woff2");${more}}`;

test('follows links, imports and unicode-range on a page', async (t) => {
  const url = await serve(t, {
    '/': `<html lang="ru"><meta charset="utf-8"><link rel="stylesheet" href="/css/a.css"><style>${face('Inline', 'full-latin.woff2')}</style>`,
    '/css/a.css': `@import "b.css"; ${face('Split', '../no-latin-ext.woff2', 'unicode-range:U+0000-00FF')} ${face('Split', '../full-latin.woff2', 'unicode-range:U+01??')}`,
    '/css/b.css': `${face('Short', '../no-latin-ext.woff2')} ${face('Lying', '../full-latin.woff2', 'unicode-range:U+0-FF')} @font-face{font-family:Fallback;src:local("Arial")}`,
  });
  const report = await check(url);
  const missing = Object.fromEntries(report.fonts.map((font) => [font.family, font.missing.latin2026.join('')]));
  assert.deepEqual(missing, { Inline: '', Split: '', Short: 'ĞğŞş', Lying: 'ĞğŞş' });
  assert.deepEqual(report.page, { lang: 'ru', utf8: true });
  assert.deepEqual(report.problems, []);
});

test('a font that cannot be read is a problem, not a missing letter', async (t) => {
  const url = await serve(t, { '/': `<html lang="uz"><style>${face('Gone', 'gone.woff2')}</style>` });
  const report = await check(url);
  assert.equal(report.fonts.length, 0);
  assert.match(report.problems[0], /Gone.*404/);
});

test('exit codes', async () => {
  const run = (...args) => promisify(execFile)(process.execPath, [fileURLToPath(new URL('../cli/index.js', import.meta.url)), ...args]).then(() => 0, (error) => error.code);
  assert.deepEqual(
    await Promise.all([run('check', fixture('full-latin.woff2')), run('check', fixture('no-latin-ext.woff2')), run('check', 'nothing-here.html'), run('oops')]),
    [0, 1, 2, 2],
  );
});
