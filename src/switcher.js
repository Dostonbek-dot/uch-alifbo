// The same word in three alphabets says what each button does without a label.
const CHOICES = [
  { alphabet: 'latin1995', text: 'Oʻz', label: 'Oʻz, 1995-yilgi lotin alifbosi', lang: 'uz-Latn' },
  { alphabet: 'latin2026', text: 'Öz', label: 'Öz, yangi lotin alifbosi', lang: 'uz-Latn' },
  { alphabet: 'cyrillic', text: 'Ўз', label: 'Ўз, кирилл алифбоси', lang: 'uz-Cyrl' },
];

const CSS = `
:host { all: initial; display: inline-block; font-family: inherit; }
:host([data-floating]) { position: fixed; z-index: 2147483000; bottom: max(16px, env(safe-area-inset-bottom)); }
:host([data-floating="left"]) { left: 16px; }
:host([data-floating="right"]) { right: 16px; }
:host([hidden]) { display: none; }
div {
  display: inline-flex; padding: 3px; gap: 2px;
  border-radius: var(--alifbo-radius, 12px);
  background: var(--alifbo-background, #fff);
  box-shadow: 0 0 0 1px var(--alifbo-border, rgb(0 0 0 / .14));
}
:host([data-floating]) div { box-shadow: 0 0 0 1px var(--alifbo-border, rgb(0 0 0 / .14)), 0 6px 20px rgb(0 0 0 / .16); }
button {
  all: unset; box-sizing: border-box; min-width: 44px; height: 38px; padding: 0 10px;
  display: grid; place-items: center; cursor: pointer; user-select: none;
  border-radius: calc(var(--alifbo-radius, 12px) - 3px);
  font: 600 16px/1 var(--alifbo-font, system-ui, sans-serif);
  color: var(--alifbo-text, #1c1c1e);
  -webkit-tap-highlight-color: transparent;
}
button:hover { background: var(--alifbo-hover, rgb(0 0 0 / .06)); }
button[aria-pressed="true"] { background: var(--alifbo-active, #1c1c1e); color: var(--alifbo-active-text, #fff); }
button:focus-visible { outline: 2px solid var(--alifbo-focus, #2563eb); outline-offset: 2px; }
@media (pointer: coarse) { button { height: 44px; } }
@media print { :host { display: none; } }
@media (forced-colors: active) { button[aria-pressed="true"] { forced-color-adjust: none; background: Highlight; color: HighlightText; } }
`;

export function createSwitcher({ document, host, onChoose }) {
  const shadow = host.attachShadow({ mode: 'open' });
  try {
    // Works on sites whose security policy forbids inline <style>
    const sheet = new document.defaultView.CSSStyleSheet();
    sheet.replaceSync(CSS);
    shadow.adoptedStyleSheets = [sheet];
  } catch {
    const style = document.createElement('style');
    style.textContent = CSS;
    shadow.append(style);
  }

  const group = document.createElement('div');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Alifbo');
  const buttons = CHOICES.map(({ alphabet, text, label, lang }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.lang = lang;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => onChoose(alphabet));
    group.append(button);
    return [alphabet, button];
  });
  shadow.append(group);

  return {
    mark(current) {
      for (const [alphabet, button] of buttons) button.setAttribute('aria-pressed', String(alphabet === current));
    },
  };
}
