import { ALPHABETS } from './convert.js';
import { createPage } from './page.js';
import { createSwitcher } from './switcher.js';

const STORAGE_KEY = 'uch-alifbo';

/**
 * Add the alphabet switcher to the page.
 *
 * @param {object} [options]
 * @param {'latin1995'|'latin2026'|'cyrillic'} [options.from] Alphabet the site is written in. Detected when left out.
 * @param {'latin1995'|'latin2026'|'cyrillic'} [options.initial] What a first-time visitor sees. The site's own alphabet when left out.
 * @param {string[]} [options.keep] Names that stay as they are, such as your brand.
 * @param {'left'|'right'} [options.position] Corner for the switcher when the page has no [data-uch-alifbo] element.
 * @param {boolean} [options.anyLang] Also run when <html lang> is not Uzbek.
 */
export function start({ from, initial, keep, position = 'left', anyLang = false } = {}) {
  for (const value of [from, initial]) {
    if (value && !ALPHABETS.includes(value)) throw new Error(`uch-alifbo: unknown alphabet "${value}". Use ${ALPHABETS.join(', ')}.`);
  }
  const root = document.documentElement;
  const isUzbek = () => anyLang || !root.lang || /^uz/i.test(root.lang);
  let page;
  let switchers = [];
  let floating;

  function choose(alphabet, save = true) {
    if (!ALPHABETS.includes(alphabet)) throw new Error(`uch-alifbo: unknown alphabet "${alphabet}".`);
    if (save) write(alphabet);
    page?.show(alphabet);
    for (const switcher of switchers) switcher.mark(alphabet);
    document.dispatchEvent(new CustomEvent('alifbochange', { detail: { alphabet } }));
  }

  function open() {
    page = createPage({ document, from, keep });
    let hosts = [...document.querySelectorAll('[data-uch-alifbo]')];
    if (!hosts.length) {
      floating = document.createElement('div');
      floating.dataset.floating = position === 'right' ? 'right' : 'left';
      document.body.append(floating);
      hosts = [floating];
    }
    switchers = hosts.map((host) => {
      host.hidden = false;
      if (host.uchAlifbo) return host.uchAlifbo;
      return (host.uchAlifbo = createSwitcher({ document, host, onChoose: (alphabet) => choose(alphabet) }));
    });
    choose(read() ?? initial ?? page.site, false);
  }

  function close() {
    page?.stop();
    page = undefined;
    floating?.remove();
    for (const host of document.querySelectorAll('[data-uch-alifbo]')) host.hidden = true;
  }

  // Sites that change language without loading a new page change <html lang>
  const languageObserver = new MutationObserver(() => {
    if (page && root.getAttribute('lang') === page.writtenLang) return;
    const lang = root.getAttribute('lang');
    if (page && !isUzbek()) {
      close();
      root.setAttribute('lang', lang);
    } else if (!page && isUzbek()) {
      open();
    }
  });
  languageObserver.observe(root, { attributes: true, attributeFilter: ['lang'] });

  if (isUzbek()) {
    open();
  } else {
    for (const host of document.querySelectorAll('[data-uch-alifbo]')) host.hidden = true;
    console.warn(`uch-alifbo: <html lang="${root.lang}"> is not Uzbek, so the switcher is hidden. Set lang="uz", or add data-any-lang.`);
  }

  return {
    choose,
    get alphabet() {
      return page?.current;
    },
    /** Typed text in the site's own alphabet, for a search box you handle yourself. */
    toSite: (text) => page?.toSite(text) ?? text,
    /** The same key for шаҳар, shahar and şahar. */
    searchKey: (text) => page?.searchKey(text) ?? text.toLowerCase(),
    stop() {
      languageObserver.disconnect();
      close();
    },
  };
}

function read() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return ALPHABETS.includes(value) ? value : undefined;
  } catch {
    return undefined; // storage is blocked
  }
}

function write(alphabet) {
  try {
    localStorage.setItem(STORAGE_KEY, alphabet);
  } catch {
    // storage is blocked: the choice lasts until the page closes
  }
}
