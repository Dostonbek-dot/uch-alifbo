import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fontCharacters } from './cmap.js';

export const LETTERS = {
  latin2026: [...'ÖöĞğŞşÇç'],
  latin1995: [...'ʻʼ'],
  cyrillic: [...'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЪЬЭЮЯЎҚҒҲабвгдеёжзийклмнопрстуфхцчшъьэюяўқғҳ'],
};
const NEEDED = Object.values(LETTERS).flat();
const ALPHABET = [...'abcdefghijklmnopqrstuvwxyz'];
// Font services send old formats without subsets to programs they do not know
const USER_AGENT = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 uch-alifbo';

/** Check a page, stylesheet or font file. `target` is a web address or a path. */
export async function check(target) {
  const url = /^https?:/i.test(target) ? new URL(target) : pathToFileURL(target);
  const problems = [];
  const report = { target, page: undefined, fonts: [], problems };

  if (/\.(?:woff2?|ttf|otf)$/i.test(url.pathname)) {
    report.fonts.push(summarise(url.pathname.split('/').at(-1), [{ ranges: undefined, characters: fontCharacters(await load(url)) }]));
    return report;
  }

  const first = await load(url);
  const text = first.toString('utf8');
  const faces = [];
  const seen = new Set();

  async function readCss(css, base) {
    css = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, body] of css.matchAll(/@font-face\s*\{([^}]*)\}/gi)) {
      const face = readFace(body, base);
      if (face.src) faces.push(face); // local() only: a system font
    }
    const imports = [...css.matchAll(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/gi)];
    await Promise.all(imports.map(([, href]) => readSheet(href, base)));
  }

  async function readSheet(href, base) {
    let sheet;
    try {
      sheet = new URL(href, base);
      if (seen.has(sheet.href)) return;
      seen.add(sheet.href);
      await readCss((await load(sheet)).toString('utf8'), sheet);
    } catch (error) {
      problems.push(`Could not read the stylesheet ${sheet?.href ?? href}: ${error.message}`);
    }
  }

  if (/\.css$/i.test(url.pathname)) {
    await readCss(text, url);
  } else {
    const html = text.replace(/<!--[\s\S]*?-->/g, '');
    const baseHref = html.match(/<base\b[^>]*\bhref\s*=\s*["']?([^"'\s>]+)/i)?.[1];
    const base = baseHref ? new URL(baseHref, url) : url;
    report.page = {
      lang: attribute(html.match(/<html\b[^>]*>/i)?.[0] ?? '', 'lang'),
      utf8: /charset\s*=\s*["']?utf-?8/i.test(first.contentType ?? '') || /<meta\b[^>]*charset\s*=\s*["']?utf-?8/i.test(html),
    };
    const links = [...html.matchAll(/<link\b[^>]*>/gi)]
      .map(([tag]) => tag)
      .filter((tag) => /\bstylesheet\b/i.test(attribute(tag, 'rel') ?? '') || /^style$/i.test(attribute(tag, 'as') ?? ''))
      .map((tag) => attribute(tag, 'href'))
      .filter(Boolean);
    const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(([, css]) => css);
    await Promise.all([...links.map((href) => readSheet(href, base)), ...styles.map((css) => readCss(css, base))]);
  }

  const files = new Map();
  await Promise.all(
    faces.map(async (face) => {
      if (!NEEDED.concat(ALPHABET).some((letter) => inRanges(letter, face.ranges))) return;
      if (!files.has(face.src.href)) files.set(face.src.href, load(face.src).then(fontCharacters));
      try {
        face.characters = await files.get(face.src.href);
      } catch (error) {
        face.failed = true;
        problems.push(`Could not read a font of "${face.family}" (${shorten(face.src.href)}): ${error.message}`);
      }
    }),
  );

  const families = Map.groupBy(faces, (face) => face.family);
  for (const [family, all] of families) {
    // One unread file would make every letter in it look missing
    if (all.some((face) => face.failed)) continue;
    report.fonts.push(summarise(family, all.filter((face) => face.characters)));
  }
  return report;
}

function summarise(family, faces) {
  const missing = { latin2026: new Set(), latin1995: new Set(), cyrillic: new Set() };
  let plain = 0;
  for (const group of Map.groupBy(faces, (face) => `${face.weight} ${face.style}`).values()) {
    const has = (letter) => group.some((face) => inRanges(letter, face.ranges) && face.characters.has(letter.codePointAt(0)));
    plain = Math.max(plain, ALPHABET.filter(has).length);
    for (const [alphabet, letters] of Object.entries(LETTERS)) {
      for (const letter of letters) if (!has(letter)) missing[alphabet].add(letter);
    }
  }
  return {
    family,
    // Icon fonts, and fonts cut down to one heading or a few digits
    partial: plain < 20 || /icon|awesome|glyph|symbol/i.test(family),
    missing: Object.fromEntries(Object.entries(missing).map(([alphabet, letters]) => [alphabet, [...letters]])),
  };
}

function readFace(body, base) {
  const value = (name) => body.match(new RegExp(`(?:^|[;{\\s])${name}\\s*:\\s*([^;]*(?:data:[^)]*\\)[^;]*)?)`, 'i'))?.[1].trim();
  const sources = [...body.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi)].map((match) => (match[1] ?? match[2] ?? match[3]).trim());
  const readable =
    sources.find((source) => /\.(?:woff2?|ttf|otf)(?:$|[?#])|^data:[^,]*(?:font|woff|octet-stream)/i.test(source)) ??
    sources.find((source) => !/\.(?:eot|svg)(?:$|[?#])|^data:image/i.test(source));
  return {
    family: (value('font-family') ?? 'unnamed').replace(/^["']|["']$/g, ''),
    weight: value('font-weight') ?? 'normal',
    style: value('font-style') ?? 'normal',
    ranges: value('unicode-range')
      ?.split(',')
      .map((part) => part.trim().replace(/^u\+/i, ''))
      .map((part) => (part.includes('?') ? [part.replaceAll('?', '0'), part.replaceAll('?', 'F')] : part.split('-')))
      .map(([from, to = from]) => [parseInt(from, 16), parseInt(to, 16)]),
    src: readable && new URL(readable, base),
  };
}

function inRanges(letter, ranges) {
  const code = letter.codePointAt(0);
  return !ranges || ranges.some(([from, to]) => code >= from && code <= to);
}

function attribute(tag, name) {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return (match?.[1] ?? match?.[2] ?? match?.[3])?.replaceAll('&amp;', '&');
}

const shorten = (href) => (href.length > 90 ? `${href.slice(0, 87)}...` : href);

async function load(url) {
  if (url.protocol === 'file:') return readFile(fileURLToPath(url));
  const response = await fetch(url, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`the server answered ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  data.contentType = response.headers.get('content-type');
  return data;
}
