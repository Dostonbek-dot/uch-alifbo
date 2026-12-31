// Puts the plugin together in dist/uch-alifbo-wordpress.zip, ready for Plugins > Add New > Upload
import { execFileSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const folder = `${root}dist/wordpress/uch-alifbo`;
rmSync(`${root}dist/wordpress`, { recursive: true, force: true });
rmSync(`${root}dist/uch-alifbo-wordpress.zip`, { force: true });
cpSync(`${root}wordpress`, folder, { recursive: true, filter: (path) => !path.endsWith('build.js') });
cpSync(`${root}dist/uch-alifbo.js`, `${folder}/uch-alifbo.js`);
execFileSync('zip', ['-qrX', '../uch-alifbo-wordpress.zip', 'uch-alifbo'], { cwd: `${root}dist/wordpress` });
