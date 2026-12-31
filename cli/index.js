#!/usr/bin/env node
import { check, LETTERS } from './check.js';

const HELP = `Check that a website's fonts have the letters of the new Uzbek alphabet.

  npx uch-alifbo check https://example.uz
  npx uch-alifbo check index.html
  npx uch-alifbo check font.woff2

  --json   print the result as JSON

Exit code: 0 all fonts have Ö Ğ Ş Ç, 1 some do not, 2 the check could not be finished.`;

const args = process.argv.slice(2);
const json = args.includes('--json');
const [command, target] = args.filter((arg) => !arg.startsWith('--'));

if (command !== 'check' || !target) {
  console.log(HELP);
  process.exit(args.length === 0 || args.includes('--help') ? 0 : 2);
}

try {
  const report = await check(target);
  const failed = report.fonts.some((font) => !font.partial && font.missing.latin2026.length);
  console.log(json ? JSON.stringify(report, null, 2) : print(report));
  process.exitCode = failed ? 1 : report.problems.length ? 2 : 0;
} catch (error) {
  console.error(`Could not check ${target}: ${error.cause?.message ?? error.message}`);
  process.exitCode = 2;
}

function print({ page, fonts, problems }) {
  const lines = [''];
  const text = fonts.filter((font) => !font.partial);
  for (const { family, missing } of text) {
    lines.push(missing.latin2026.length ? `✗ ${family}: no ${missing.latin2026.join(' ')}` : `✓ ${family}: has Ö Ğ Ş Ç`);
    if (missing.latin1995.length) lines.push(`    also no ${missing.latin1995.join(' ')} (the marks in oʻ and maʼno)`);
    if (missing.cyrillic.length === LETTERS.cyrillic.length) lines.push('    no Cyrillic');
    else if (missing.cyrillic.length) lines.push(`    Cyrillic without ${missing.cyrillic.join(' ')}`);
  }
  const partial = fonts.filter((font) => font.partial).map((font) => font.family);
  if (partial.length) lines.push(`- Skipped, icons or only a few letters: ${partial.join(', ')}`);
  if (!text.length && !problems.length) lines.push('No web fonts in the HTML or CSS. Fonts added by JavaScript are not seen.');
  if (page && !page.utf8) lines.push('! The page does not declare UTF-8. Ğ and Ş may turn into other symbols.');
  if (page && !page.lang) lines.push('! <html> has no lang. Set lang="uz".');
  else if (page && !/^uz/i.test(page.lang)) lines.push(`! <html lang="${page.lang}">. An Uzbek page needs lang="uz".`);
  for (const problem of problems) lines.push(`! ${problem}`);
  if (text.some((font) => font.missing.latin2026.length)) {
    lines.push('', 'Missing letters are drawn in another font, so words look uneven.', 'With Google Fonts or Fontsource, add the "latin-ext" subset.');
  }
  return lines.join('\n') + '\n';
}
