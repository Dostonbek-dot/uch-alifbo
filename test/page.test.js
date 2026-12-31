import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { start } from '../src/index.js';

function open(body, options = {}, { lang = 'uz', saved } = {}) {
  const dom = new JSDOM(`<!doctype html><html${lang ? ` lang="${lang}"` : ''}><head><title>Shahar</title></head><body>${body}</body></html>`, {
    url: 'https://example.uz/',
  });
  const { window } = dom;
  for (const name of ['window', 'document', 'localStorage', 'MutationObserver', 'CustomEvent']) globalThis[name] = name === 'window' ? window : window[name];
  if (saved) window.localStorage.setItem('uch-alifbo', saved);
  const app = start(options);
  return { app, window, document: window.document, $: (selector) => window.document.querySelector(selector) };
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test('switches text, title and attributes, and back exactly', () => {
  const { app, document, $ } = open(`<h1>Toshkent sho'rvasi</h1><input placeholder="Shahar"><img alt="Choy" title="G'isht">`);
  const before = document.body.innerHTML;
  app.choose('latin2026');
  assert.equal($('h1').textContent, 'Toşkent şörvasi');
  assert.equal(document.title, 'Şahar');
  assert.equal($('input').placeholder, 'Şahar');
  assert.equal($('img').alt, 'Çoy');
  app.choose('cyrillic');
  assert.equal($('h1').textContent, 'Тошкент шўрваси');
  assert.equal(document.documentElement.lang, 'uz-Cyrl');
  app.choose('latin1995');
  assert.equal(document.body.innerHTML, before);
  assert.equal(document.documentElement.lang, 'uz');
});

test('leaves code, other languages, marked parts, links and typed text', () => {
  const { app, $ } = open(`<svg><style>.choy{fill:red}</style></svg><code>shahar</code><p lang="en">ship <b lang="uz">shahar</b></p><p translate="no">Choy</p>
    <div data-alifbo="off">Choy</div><textarea>Choy</textarea><input id="typed" value="Choy"><a href="/shahar#choy">Choy</a>`);
  app.choose('latin2026');
  assert.equal($('code').textContent, 'shahar');
  assert.equal($('style').textContent, '.choy{fill:red}');
  assert.equal($('p').textContent, 'ship şahar');
  assert.equal($('[translate]').textContent, 'Choy');
  assert.equal($('[data-alifbo]').textContent, 'Choy');
  assert.equal($('textarea').value, 'Choy');
  assert.equal($('#typed').value, 'Choy');
  assert.equal($('a').getAttribute('href'), '/shahar#choy');
  assert.equal($('a').textContent, 'Çoy');
});

test('joins a word across inline elements but not across menu items', () => {
  const { app, $ } = open(`<p><b>S</b>hahar</p><nav style="display:flex"><a>Narxlars</a><a>holat</a></nav>`);
  app.choose('latin2026');
  assert.equal($('p').innerHTML, '<b>Ş</b>ahar');
  assert.equal($('nav').textContent, 'Narxlarsholat');
});

test('text next to an email address is not read as part of it', () => {
  const { app, $ } = open(`<footer style="display:flex"><span>Choy tayyor.</span><a>salom@choy.uz</a></footer>`);
  app.choose('cyrillic');
  assert.equal($('footer').textContent, 'Чой тайёр.salom@choy.uz');
});

test('converts what is added or changed later', async () => {
  const { app, document, $ } = open('<ul><li>Choy</li></ul><p>Shahar</p>');
  app.choose('cyrillic');
  $('ul').insertAdjacentHTML('beforeend', '<li>Shoʻrva</li>');
  $('p').firstChild.data = 'Qishloq';
  await settle();
  assert.equal($('ul').textContent, 'ЧойШўрва');
  assert.equal($('p').textContent, 'Қишлоқ');
  app.choose('latin1995');
  assert.equal($('p').textContent, 'Qishloq');
  assert.equal($('ul').textContent, 'ChoyShoʻrva');
  assert.ok(document);
});

test('restores slides that a carousel cloned after the switch', async () => {
  const { app, $ } = open('<div><p>Choy</p></div>');
  app.choose('cyrillic');
  $('div').append($('p').cloneNode(true));
  await settle();
  app.choose('latin1995');
  assert.equal($('div').textContent, 'ChoyChoy');
});

test('forms send what they sent before', () => {
  const { app, window, $ } = open(`<form><select name="city"><option>Toshkent</option></select>
    <input type="submit" name="op" value="Choy"><input type="submit" id="plain" value="Choy"></form>`);
  app.choose('cyrillic');
  assert.equal($('option').textContent, 'Тошкент');
  assert.equal(new window.FormData($('form')).get('city'), 'Toshkent');
  assert.equal($('[name=op]').value, 'Choy');
  assert.equal($('#plain').value, 'Чой');
});

test('search forms send the alphabet of the site', () => {
  const { window, $ } = open(`<p>o'zbek sho'rva</p><form><input type="search" name="q"></form>`);
  $('input').value = 'ўзбек';
  // jsdom does not send this event; browsers do on every submit
  const formData = new window.FormData($('form'));
  $('form').dispatchEvent(Object.assign(new window.Event('formdata', { bubbles: true }), { formData }));
  assert.equal(formData.get('q'), "o'zbek");
  assert.equal($('input').value, 'ўзбек');
});

test('the switcher works, is labelled and remembers the choice', () => {
  const { window, document } = open('<p>Shahar</p>');
  const buttons = [...document.querySelector('[data-floating]').shadowRoot.querySelectorAll('button')];
  assert.deepEqual(buttons.map((button) => button.getAttribute('aria-pressed')), ['true', 'false', 'false']);
  buttons[1].click();
  assert.equal(document.querySelector('p').textContent, 'Şahar');
  assert.deepEqual(buttons.map((button) => button.getAttribute('aria-pressed')), ['false', 'true', 'false']);
  assert.equal(window.localStorage.getItem('uch-alifbo'), 'latin2026');
});

test('uses the saved choice, then the initial one', () => {
  assert.equal(open('<p>Shahar</p>', { initial: 'latin2026' }).$('p').textContent, 'Şahar');
  assert.equal(open('<p>Shahar</p>', { initial: 'latin2026' }, { saved: 'cyrillic' }).$('p').textContent, 'Шаҳар');
});

test('goes into the place the page gives it', () => {
  const { document, $ } = open('<header data-uch-alifbo></header><p>Choy</p>');
  assert.ok($('header').shadowRoot);
  assert.equal(document.querySelector('[data-floating]'), null);
});

test('steps aside when the site changes to another language, and comes back', async () => {
  const { app, document, $ } = open('<header data-uch-alifbo></header><p>Shahar</p>');
  app.choose('cyrillic');
  document.documentElement.lang = 'en';
  $('p').textContent = 'Ship';
  await settle();
  assert.equal($('p').textContent, 'Ship');
  assert.equal($('header').hidden, true);
  assert.equal(document.documentElement.lang, 'en');
  document.documentElement.lang = 'uz';
  $('p').textContent = 'Shahar';
  await settle();
  assert.equal($('p').textContent, 'Шаҳар');
  assert.equal($('header').hidden, false);
});

test('does nothing on a page in another language', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const { app, $ } = open('<p>Shahar</p>', { initial: 'cyrillic' }, { lang: 'en' });
  assert.equal($('p').textContent, 'Shahar');
  assert.equal($('[data-floating]'), null);
  assert.equal(app.toSite('şahar'), 'şahar');
  assert.equal(warn.mock.callCount(), 1);
});

test('stop puts the page back', () => {
  const { app, $ } = open('<p>Shahar</p>', { initial: 'cyrillic' });
  app.stop();
  assert.equal($('p').textContent, 'Shahar');
  assert.equal($('[data-floating]'), null);
});

test('rejects an unknown alphabet', () => {
  assert.throws(() => open('<p>Choy</p>', { from: 'latin' }), /unknown alphabet/);
});
