// <script src="uch-alifbo.js" defer data-keep="My Brand, Other Name"></script>
import { start } from './index.js';

const { from, initial, keep, position, anyLang } = document.currentScript?.dataset ?? {};

function run() {
  window.uchAlifbo = start({
    from,
    initial,
    keep: keep?.split(','),
    position,
    anyLang: anyLang !== undefined,
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
else run();
