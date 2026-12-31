// <script src="uch-alifbo.js" defer data-keep="My Brand, Other Name"></script>
// or window.uchAlifboOptions = { keep: ['My Brand'] } before it, for sites that merge their scripts
import { start } from './index.js';

const { from, initial, keep, position, anyLang } = document.currentScript?.dataset ?? {};
const given = { from, initial, position, keep: keep?.split(','), anyLang: anyLang !== undefined || undefined };

function run() {
  const options = { ...window.uchAlifboOptions };
  for (const [name, value] of Object.entries(given)) if (value !== undefined) options[name] = value;
  window.uchAlifbo = start(options);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
else run();
