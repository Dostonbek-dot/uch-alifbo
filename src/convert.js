import { createTransliterator } from 'lotin-kirill';
import { abbreviations as uzbekAbbreviations, exceptions } from 'lotin-kirill/exceptions';
import { ABBREVIATIONS, BRANDS } from './brands.js';

export const ALPHABETS = ['latin1995', 'latin2026', 'cyrillic'];

const APOSTROPHES = "'`´ʻʼ‘’";
const CYRILLIC = /\p{Script=Cyrillic}/u;
const RUSSIAN_ONLY = /[ыщ]/i; // letters the Uzbek Cyrillic alphabet does not have
const NEW_LATIN = /[öğşç]/i;
const OLD_LATIN = new RegExp(`[sc]h|[og][${APOSTROPHES}]`, 'i');
// In the 2026 alphabet these keep a real s + h
const REAL_S_H = /(?:ishoq|ashob)/gi;

const LINK =
  /(?:https?:\/\/|www\.)\S+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?<![\p{L}\p{N}])@\w+|(?<![\p{L}\p{N}@])(?:[a-z0-9-]+\.)+(?:uz|com|org|net|ru|io|me|dev|app|page|info|edu|gov)(?![\p{L}\p{N}])(?:\/\S*)?/giu;
const WORD = new RegExp(`[\\p{L}\\p{N}]+(?:[${APOSTROPHES}-][\\p{L}\\p{N}]+)*`, 'gu');
const ICON = /[\uE000-\uF8FF]/g; // icon fonts put their pictures here
const HOLE = '\uE000';

const SUFFIX = `(?:[${APOSTROPHES}-]?(?:lar)?(?:imiz|ingiz|im|ing|si|i)?(?:ning|ni|gacha|ga|dagi|dan|da|dek|cha)?)`;

const converter = createTransliterator({ exceptions: [...exceptions, ...uzbekAbbreviations] });
// The State Security Service, which the converter takes for the Roman numeral 520
const DXX = /(?<![\p{L}\p{N}])DXX(?![\p{L}\p{N}])/gu;

/** Google, Windows, iPhone, café: words the Uzbek alphabet does not spell. */
function isForeign(word) {
  if (CYRILLIC.test(word) || OLD_LATIN.test(word.replace(/[sc]h/gi, '')) || NEW_LATIN.test(word)) return false;
  const capitalInside = /[a-z][A-Z]/.test(word.replace(/[SC]h/g, 'X')); // iPhone, but not MChJ
  return capitalInside || /w|c(?!h)/i.test(word) || /[^a-z\d'`´ʻʼ‘’-]/i.test(word);
}

function namesPattern(names, flags) {
  const escaped = names
    .map((name) => name.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((name) =>
      name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(new RegExp(`[${APOSTROPHES}]`, 'g'), `[${APOSTROPHES}]`),
    );
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${escaped.join('|')})${SUFFIX}(?![\\p{L}\\p{N}])`, flags);
}

/** Which alphabet a text is written in, or undefined when it has no letters. */
export function detect(text) {
  const count = (pattern) => (text.match(new RegExp(pattern.source, 'giu')) ?? []).length;
  const cyrillic = count(CYRILLIC);
  const latin = count(/[a-z]/);
  if (!cyrillic && !latin) return undefined;
  if (cyrillic > latin) return 'cyrillic';
  return count(NEW_LATIN) > count(OLD_LATIN) ? 'latin2026' : 'latin1995';
}

/**
 * A page in one alphabet often has some text in another: new posts in the new alphabet,
 * a comment in Cyrillic, a paragraph in Russian. Returns how to read it, or undefined to leave it.
 */
function readAs(text, from) {
  const cyrillic = CYRILLIC.test(text);
  if (from === 'cyrillic') return cyrillic && !RUSSIAN_ONLY.test(text) ? from : undefined;
  if (cyrillic) return from;
  const other = from === 'latin1995' ? NEW_LATIN.test(text) : OLD_LATIN.test(text.replace(REAL_S_H, ''));
  return other ? 'auto' : from;
}

const abbreviations = namesPattern(ABBREVIATIONS, 'gu');

export function createConverter({ keep = [] } = {}) {
  const names = namesPattern([...BRANDS, ...keep], 'giu');

  function protectedSpans(text) {
    const spans = [];
    for (const pattern of [LINK, names, abbreviations, ICON]) {
      for (const match of text.matchAll(pattern)) spans.push([match.index, match.index + match[0].length]);
    }
    for (const match of text.matchAll(WORD)) {
      if (isForeign(match[0])) spans.push([match.index, match.index + match[0].length]);
    }
    spans.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const merged = [];
    for (const span of spans) {
      const last = merged.at(-1);
      if (last && span[0] < last[1]) last[1] = Math.max(last[1], span[1]);
      else merged.push(span);
    }
    return merged;
  }

  function transliterate(parts, from, to) {
    const text = parts.join('');
    const spans = protectedSpans(text);
    const kept = [];
    let start = 0;
    const masked = parts.map((part) => {
      const end = start + part.length;
      let out = '';
      let at = start;
      for (const span of spans) {
        const a = Math.max(span[0], start);
        const b = Math.min(span[1], end);
        if (a >= b) continue;
        out += text.slice(at, a) + HOLE;
        kept.push(text.slice(a, b));
        at = b;
      }
      start = end;
      out += text.slice(at, end);
      return to === 'cyrillic' ? out.replace(DXX, 'ДХХ') : out;
    });
    return converter
      .transliterateParts(masked, { from, to })
      .map((part) => part.replaceAll(HOLE, () => kept.shift()));
  }

  /** Convert neighbouring pieces of one text (`<b>S</b>hahar`), giving each piece its own result. */
  function convertParts(parts, { from, to }) {
    const text = parts.join('');
    const read = readAs(text, from);
    if (!read || read === to) return parts;

    return transliterate(parts, read, to);
  }

  const convert = (text, options) => convertParts([text], options)[0];

  /**
   * Turn what a visitor typed into the alphabet the site is stored in, so its own search finds it.
   * Text that already fits is returned as typed. `apostrophe` is the one the site uses in oʻ and gʻ.
   */
  function toSite(query, site, apostrophe = 'ʻ') {
    if (RUSSIAN_ONLY.test(query)) return query;
    const fits =
      site === 'cyrillic'
        ? CYRILLIC.test(query)
        : !CYRILLIC.test(query) && !(site === 'latin1995' ? NEW_LATIN : OLD_LATIN).test(query);
    if (fits) return query;
    const [out] = transliterate([query], 'auto', site);
    return site === 'latin1995' ? out.replace(/([og])ʻ/gi, `$1${apostrophe}`) : out;
  }

  /** The same key for шаҳар, shahar and şahar. For comparing only, never for showing. */
  function searchKey(text) {
    return converter
      .transliterate(text, { from: 'auto', to: 'latin2026' })
      .toLowerCase()
      .replaceAll('ö', 'o')
      .replaceAll('ğ', 'g')
      .replace(new RegExp(`[${APOSTROPHES}]`, 'g'), '')
      .trim();
  }

  return { convert, convertParts, toSite, searchKey };
}

/** The apostrophe a site types in oʻ and gʻ, so a converted search matches its database. */
export function siteApostrophe(text) {
  const counts = {};
  for (const [, mark] of text.matchAll(new RegExp(`[og]([${APOSTROPHES}])`, 'gi'))) counts[mark] = (counts[mark] ?? 0) + 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'ʻ';
}
