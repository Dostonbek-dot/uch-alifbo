import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createConverter, detect, siteApostrophe } from '../src/convert.js';

const { convert, convertParts, toSite, searchKey } = createConverter({ keep: ['Bahor Studio', 'Choʻqqi'] });
const all = (text, from = 'latin1995') => ['latin2026', 'cyrillic'].map((to) => convert(text, { from, to }));

test('converts to both other alphabets', () => {
  assert.deepEqual(all("O'zbekiston, Toshkent shahri"), ['Özbekiston, Toşkent şahri', 'Ўзбекистон, Тошкент шаҳри']);
  assert.deepEqual(all('Choy, gʻisht, SHAHAR'), ['Çoy, ğişt, ŞAHAR', 'Чой, ғишт, ШАҲАР']);
  assert.equal(convert('Ўзбекистон шаҳри', { from: 'cyrillic', to: 'latin2026' }), 'Özbekiston şahri');
});

test('keeps brands and foreign words, with Uzbek endings', () => {
  for (const text of ['Google', 'Chrome', 'Photoshopda', "Google'ning", 'Windows', 'iPhone', 'Facebook', 'YouTubedagi', 'Wi-Fi', 'café', 'AI', 'PDFda', 'Google Maps']) {
    assert.deepEqual(all(text), [text, text]);
  }
  assert.equal(convert('Bahor Studio kursi', { from: 'latin1995', to: 'cyrillic' }), 'Bahor Studio курси');
  assert.equal(convert("Cho'qqi sayohati", { from: 'latin1995', to: 'latin2026' }), "Cho'qqi sayohati");
});

test('a brand is not found inside an Uzbek word', () => {
  assert.equal(convert('Aida va uiga zoomarket onlayn', { from: 'latin1995', to: 'cyrillic' }), 'Аида ва уига зоомаркет онлайн');
});

test('abbreviations with Uzbek letters are not taken for foreign words', () => {
  assert.deepEqual(all('OʻzLiDeP, MChJ, DXX'), ['ÖzLiDeP, MÇJ, DXX', 'ЎзЛиДеП, МЧЖ, ДХХ']);
});

test('keeps links, email and handles', () => {
  for (const text of ['https://choy.uz/sharh?sh=1', 'www.shahar.uz', 'info@choyxona.uz', '@choyxona_shahri', 'choyxona.uz/menyu']) {
    assert.deepEqual(all(text), [text, text]);
  }
  assert.equal(convert('Shahar boʻyicha. Choy', { from: 'latin1995', to: 'latin2026' }), 'Şahar böyiça. Çoy');
});

test('keeps icon font characters', () => {
  assert.equal(convert('\uE8B6 Choy Google \uF001', { from: 'latin1995', to: 'latin2026' }), '\uE8B6 Çoy Google \uF001');
});

test('converts a word that is split between elements', () => {
  assert.deepEqual(convertParts(['S', 'hahar'], { from: 'latin1995', to: 'latin2026' }), ['Ş', 'ahar']);
  assert.deepEqual(convertParts(['You', 'Tube shahri'], { from: 'latin1995', to: 'cyrillic' }), ['You', 'Tube шаҳри']);
});

test('reads new-alphabet text on an old-alphabet site and the reverse', () => {
  assert.equal(convert('Toşkent shahri', { from: 'latin1995', to: 'cyrillic' }), 'Тошкент шаҳри');
  assert.equal(convert('Toşkent shahri', { from: 'latin1995', to: 'latin1995' }), 'Toshkent shahri');
  assert.equal(convert('Choy, shoʻrva', { from: 'latin2026', to: 'latin2026' }), 'Çoy, şörva');
  assert.equal(convert('Ishoq', { from: 'latin2026', to: 'cyrillic' }), 'Исҳоқ');
});

test('leaves Russian alone', () => {
  assert.equal(convert('Русский язык', { from: 'cyrillic', to: 'latin2026' }), 'Русский язык');
  assert.equal(convert('Русский', { from: 'latin1995', to: 'latin2026' }), 'Русский');
});

test('detects the alphabet', () => {
  assert.equal(detect('Toshkent shahri'), 'latin1995');
  assert.equal(detect('Toşkent şahri'), 'latin2026');
  assert.equal(detect('Тошкент шаҳри'), 'cyrillic');
  assert.equal(detect('2026'), undefined);
});

test('search text is turned into the alphabet of the site', () => {
  assert.equal(toSite('şahar', 'latin1995'), 'shahar');
  assert.equal(toSite('шаҳар', 'latin1995'), 'shahar');
  assert.equal(toSite('ўзбек', 'latin1995', "'"), "o'zbek");
  assert.equal(toSite('toshkent', 'cyrillic'), 'тошкент');
  assert.equal(toSite('iphone', 'cyrillic'), 'iphone');
  // Already fits: not even the apostrophe changes
  assert.equal(toSite("o'zbek", 'latin1995'), "o'zbek");
  assert.equal(toSite('рыба', 'latin1995'), 'рыба');
});

test('one search key for every spelling', () => {
  assert.equal(new Set(['шаҳар', 'shahar', 'Şahar', 'SHAHAR'].map(searchKey)).size, 1);
  assert.equal(new Set(['Ўзбек', "o'zbek", 'oʻzbek', 'özbek', 'ozbek'].map(searchKey)).size, 1);
});

test('finds the apostrophe the site uses', () => {
  assert.equal(siteApostrophe("o'zbek g'isht maʼno"), "'");
  assert.equal(siteApostrophe('shahar'), 'ʻ');
});
