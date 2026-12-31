import { brotliDecompressSync, inflateSync } from 'node:zlib';

// Order fixed by the WOFF2 specification; a table is named by its place in this list
const WOFF2_TAGS =
  'cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill'.match(
    /.{4}(?: |$)/g,
  ).map((tag) => tag.slice(0, 4));

/** The set of characters a font file can draw. Reads .ttf, .otf, .woff and .woff2. */
export function fontCharacters(file) {
  const data = Buffer.from(file.buffer ?? file, file.byteOffset ?? 0, file.byteLength);
  const kind = data.toString('latin1', 0, 4);
  if (kind === 'wOF2') return readCmap(woff2Table(data, 'cmap'));
  if (kind === 'wOFF') return readCmap(woffTable(data, 'cmap'));
  if (kind === 'OTTO' || kind === 'true' || data.readUInt32BE(0) === 0x00010000) return readCmap(sfntTable(data, 'cmap'));
  throw new Error('not a font file this tool can read');
}

function sfntTable(data, name) {
  for (let i = 0, at = 12; i < data.readUInt16BE(4); i++, at += 16) {
    if (data.toString('latin1', at, at + 4) !== name) continue;
    const offset = data.readUInt32BE(at + 8);
    return data.subarray(offset, offset + data.readUInt32BE(at + 12));
  }
  throw new Error(`the font has no ${name} table`);
}

function woffTable(data, name) {
  for (let i = 0, at = 44; i < data.readUInt16BE(12); i++, at += 20) {
    if (data.toString('latin1', at, at + 4) !== name) continue;
    const offset = data.readUInt32BE(at + 4);
    const packed = data.readUInt32BE(at + 8);
    const raw = data.subarray(offset, offset + packed);
    return packed < data.readUInt32BE(at + 12) ? inflateSync(raw) : raw;
  }
  throw new Error(`the font has no ${name} table`);
}

function woff2Table(data, name) {
  if (data.toString('latin1', 4, 8) === 'ttcf') throw new Error('font collections are not supported');
  let at = 48;
  const number = () => {
    let value = 0;
    for (let i = 0; i < 5; i++) {
      const byte = data[at++];
      value = value * 128 + (byte & 127);
      if (byte < 128) return value;
    }
    throw new Error('damaged font file');
  };
  let offset = 0;
  let found;
  for (let i = 0; i < data.readUInt16BE(12); i++) {
    const flags = data[at++];
    let tag = WOFF2_TAGS[flags & 63];
    if ((flags & 63) === 63) {
      tag = data.toString('latin1', at, at + 4);
      at += 4;
    }
    const version = flags >> 6;
    const length = number();
    const transformed = tag === 'glyf' || tag === 'loca' ? version !== 3 : version !== 0;
    const stored = transformed ? number() : length;
    if (tag === name) found = [offset, offset + stored];
    offset += stored;
  }
  if (!found) throw new Error(`the font has no ${name} table`);
  return brotliDecompressSync(data.subarray(at, at + data.readUInt32BE(20))).subarray(...found);
}

function readCmap(table) {
  const characters = new Set();
  for (let i = 0, at = 4; i < table.readUInt16BE(2); i++, at += 8) {
    const platform = table.readUInt16BE(at);
    const encoding = table.readUInt16BE(at + 2);
    const unicode = platform === 0 ? encoding !== 5 : platform === 3 && (encoding === 1 || encoding === 10);
    if (unicode) readSubtable(table.subarray(table.readUInt32BE(at + 4)), characters);
  }
  return characters;
}

function readSubtable(t, characters) {
  const format = t.readUInt16BE(0);
  if (format === 4) {
    const size = t.readUInt16BE(6); // twice the number of segments
    for (let i = 0; i < size; i += 2) {
      const end = t.readUInt16BE(14 + i);
      const start = t.readUInt16BE(16 + size + i);
      const delta = t.readUInt16BE(16 + size * 2 + i);
      const rangeAt = 16 + size * 3 + i;
      const range = t.readUInt16BE(rangeAt);
      for (let code = start; code <= end && code !== 0xffff; code++) {
        let glyph = code;
        if (range) {
          const glyphAt = rangeAt + range + (code - start) * 2;
          glyph = glyphAt + 1 < t.length ? t.readUInt16BE(glyphAt) : 0;
          if (!glyph) continue;
        }
        if ((glyph + delta) & 0xffff) characters.add(code);
      }
    }
  } else if (format === 6) {
    const first = t.readUInt16BE(6);
    for (let i = 0; i < t.readUInt16BE(8); i++) if (t.readUInt16BE(10 + i * 2)) characters.add(first + i);
  } else if (format === 12) {
    for (let i = 0, at = 16; i < t.readUInt32BE(12); i++, at += 12) {
      const start = t.readUInt32BE(at);
      const end = Math.min(t.readUInt32BE(at + 4), 0x10ffff);
      const glyph = t.readUInt32BE(at + 8);
      for (let code = start; code <= end; code++) if (glyph + code - start) characters.add(code);
    }
  }
}
