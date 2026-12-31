// Makes dist/uch-alifbo.js, one file for a <script> tag. It contains two libraries, so their licences go at the top.
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const { version } = JSON.parse(read('package.json'));

// All three are the same MIT text, so only the copyright lines are added
const libraries = ['node_modules/lotin-kirill/LICENSE', 'node_modules/anchorme/LICENSE.md']
  .map((path) => `${read(path).match(/^Copyright.*$/m)[0]} (${path.split('/')[1]})`);
const licence = read('LICENSE').trim().replace(/^Copyright.*$/m, (own) => [own, ...libraries].join('\n'));

await build({
  entryPoints: ['src/auto.js'],
  outfile: 'dist/uch-alifbo.js',
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  banner: { js: `/*! uch-alifbo ${version}, https://github.com/Dostonbek-dot/uch-alifbo\n\n${licence}\n*/` },
});
