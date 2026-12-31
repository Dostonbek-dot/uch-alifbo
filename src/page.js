import { createConverter, detect, siteApostrophe } from './convert.js';

// localName, because <style> inside an SVG is not in capitals
const SKIP = new Set(['script', 'style', 'noscript', 'template', 'code', 'pre', 'kbd', 'samp', 'var', 'textarea', 'iframe', 'object']);
const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'bdo', 'cite', 'del', 'em', 'font', 'i', 'ins', 'label', 'mark', 'q', 's', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u']);
const ATTRIBUTES = ['placeholder', 'title', 'alt', 'aria-label'];
const OFF = '[translate="no"], .notranslate, [data-alifbo="off"], [contenteditable]:not([contenteditable="false"])';
const SEARCH = 'input[type="search"], [role="search"] input[type="text"], [role="search"] input:not([type]), input[data-alifbo-search]';

/**
 * Shows a page in another alphabet. Only text and a few attributes change, never elements,
 * links or typed values, and the original text is kept so switching back is exact.
 */
export function createPage({ document, from, keep }) {
  const root = document.documentElement;
  const view = document.defaultView;
  const converter = createConverter({ keep });
  const texts = new WeakMap(); // Text -> { source, shown, to }
  const attributes = new WeakMap(); // Element -> { name: { source, shown, to } }
  const sources = new Map(); // shown -> source, for text that a carousel clones after conversion
  const originalLang = root.getAttribute('lang');

  const sample = document.body.textContent.length < 2e6 ? visibleText(document.body) : '';
  const site = from ?? detect(sample) ?? 'latin1995';
  const apostrophe = siteApostrophe(sample);
  let current = site;
  let writtenLang = originalLang;

  function visibleText(element) {
    let text = '';
    for (const node of element.childNodes) {
      if (node.nodeType === 3) text += node.data;
      else if (node.nodeType === 1 && !SKIP.has(node.localName) && isOn(node, true)) text += ` ${visibleText(node)}`;
    }
    return text;
  }

  /** Text in another language is left alone; `lang="uz"` inside it turns conversion back on. */
  function isOn(element, inherited) {
    const lang = element !== root && element.getAttribute('lang');
    return lang ? /^uz/i.test(lang) : inherited;
  }

  function startsOn(element) {
    const tagged = element.closest('[lang]');
    return !tagged || isOn(tagged, true);
  }

  function sourceOf(record, value) {
    if (record && record.shown === value) return record.source;
    return sources.get(value) ?? value;
  }

  function remember(source, shown) {
    if (shown !== source) sources.set(shown, source);
    return { source, shown, to: current };
  }

  function convertRun(run) {
    const stale = run.some((node) => {
      const record = texts.get(node);
      return !record || record.shown !== node.data || record.to !== current;
    });
    if (!stale) return;
    const parts = run.map((node) => sourceOf(texts.get(node), node.data));
    const shown = converter.convertParts(parts, { from: site, to: current });
    run.forEach((node, i) => {
      texts.set(node, remember(parts[i], shown[i]));
      if (node.data !== shown[i]) node.data = shown[i];
    });
  }

  function convertAttribute(element, name) {
    const value = element.getAttribute(name);
    if (!value) return;
    const records = attributes.get(element) ?? {};
    const record = records[name];
    if (record && record.shown === value && record.to === current) return;
    const source = sourceOf(record, value);
    const shown = converter.convert(source, { from: site, to: current });
    records[name] = remember(source, shown);
    attributes.set(element, records);
    if (shown !== value) element.setAttribute(name, shown);
  }

  function convertElement(element) {
    for (const name of ATTRIBUTES) convertAttribute(element, name);
    // A named button sends its value to the server, so that one has to stay
    if (element.tagName === 'INPUT' && /^(?:submit|button|reset)$/.test(element.type) && !element.name) {
      convertAttribute(element, 'value');
    }
    // Without a value attribute the server gets the option's text
    if (element.tagName === 'OPTION' && !element.hasAttribute('value')) element.setAttribute('value', element.value);
  }

  /** Text nodes that read as one text are converted together: <b>S</b>hahar is one word. */
  function walk(start) {
    if (start.closest(OFF) || start.closest([...SKIP].join())) return;
    let run = [];
    let crossed = [];
    const flush = () => {
      if (run.some((node) => node.data.trim())) convertRun(run);
      run = [];
      crossed = [];
    };
    const add = (node) => {
      const before = run.at(-1);
      // Two labels side by side in a menu touch in the markup but not on the screen
      const touch = before && /\S$/.test(before.data) && /^\S/.test(node.data);
      if (touch && crossed.some((element) => !flowsInText(element))) flush();
      run.push(node);
      crossed = [];
    };
    const visit = (element, inherited) => {
      const on = isOn(element, inherited);
      if (on) convertElement(element);
      for (const node of element.childNodes) {
        if (node.nodeType === 3) {
          if (on && node.data) add(node);
          else flush();
        } else if (node.nodeType === 1) {
          if (SKIP.has(node.localName) || node.matches(OFF)) {
            flush();
            continue;
          }
          const inline = INLINE.has(node.localName);
          if (inline) crossed.push(node);
          else flush();
          visit(node, on);
          if (inline) crossed.push(node);
          else flush();
        }
      }
    };
    visit(start, startsOn(start));
    flush();
  }

  function flowsInText(element) {
    const display = (el) => view.getComputedStyle(el).display;
    return display(element).startsWith('inline') && !/flex|grid/.test(display(element.parentElement));
  }

  function container(node) {
    let element = node.nodeType === 1 ? node : node.parentElement;
    while (element && INLINE.has(element.localName)) element = element.parentElement;
    return element;
  }

  const observer = new view.MutationObserver(update);

  function update(records) {
    const dirty = new Set();
    for (const record of records) {
      if (record.type === 'attributes') {
        dirty.add(record.target);
      } else if (record.type === 'characterData') {
        dirty.add(container(record.target));
      } else {
        for (const node of record.addedNodes) {
          if (node.nodeType === 1 || node.nodeType === 3) dirty.add(container(node));
        }
      }
    }
    for (const element of dirty) {
      if (element?.isConnected && !hasAncestorIn(element, dirty)) walk(element);
    }
    observer.takeRecords(); // our own writes
  }

  function hasAncestorIn(element, set) {
    for (let parent = element.parentElement; parent; parent = parent.parentElement) if (set.has(parent)) return true;
    return false;
  }

  function show(alphabet) {
    const pending = observer.takeRecords();
    if (pending.length) update(pending);
    current = alphabet;
    walk(root);
    writtenLang = alphabet === site ? originalLang : alphabet === 'cyrillic' ? 'uz-Cyrl' : 'uz-Latn';
    if (writtenLang === null) root.removeAttribute('lang');
    else if (root.getAttribute('lang') !== writtenLang) root.setAttribute('lang', writtenLang);
    observer.takeRecords();
  }

  const toSite = (query) => converter.toSite(query, site, apostrophe);

  /** Search forms send the site's own alphabet; the box keeps what the visitor typed. */
  function onFormData(event) {
    for (const input of event.target.querySelectorAll?.(SEARCH) ?? []) {
      if (input.name && event.formData.has(input.name)) event.formData.set(input.name, toSite(input.value));
    }
  }

  document.addEventListener('formdata', onFormData, true);
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTES });

  return {
    site,
    show,
    toSite,
    searchKey: converter.searchKey,
    get current() {
      return current;
    },
    get writtenLang() {
      return writtenLang;
    },
    stop() {
      show(site);
      observer.disconnect();
      document.removeEventListener('formdata', onFormData, true);
    },
  };
}
