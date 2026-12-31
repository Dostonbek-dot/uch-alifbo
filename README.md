# uch-alifbo

Uzbekistan's revised Latin alphabet [takes effect on 22 April 2027](https://lex.uz/uz/docs/-8548754): Sh, Ch, Oʻ and Gʻ become Ş, Ç, Ö and Ğ. For some time people will read and type Uzbek in three alphabets.

uch-alifbo ("three alphabets") does two things for a website:

- The switcher lets visitors read the site in the 1995 Latin, the new Latin or the Cyrillic alphabet. You add one line of HTML.
- The font check tells you whether the site's fonts have the new letters. You run one command.

[Oʻzbekcha](README.uz.md)

![The same page in three alphabets](docs/three-alphabets.png)

## Add the switcher

Download [uch-alifbo.js](https://github.com/Dostonbek-dot/uch-alifbo/releases/latest/download/uch-alifbo.js), put it on your site and add:

```html
<script src="/uch-alifbo.js" defer data-keep="My Brand"></script>
```

It finds out which alphabet your site is written in. The switcher appears in the bottom left corner, or inside an element you choose:

```html
<div data-uch-alifbo></div>
```

| Attribute | Meaning |
|---|---|
| `data-keep` | Names that must not change, separated by commas |
| `data-initial` | What a first-time visitor sees: `latin1995`, `latin2026` or `cyrillic`. Your site's own alphabet if left out |
| `data-from` | The alphabet of your site, if the detection is wrong |
| `data-position` | `left` or `right` corner |
| `data-any-lang` | Also run when `<html lang>` is not Uzbek |

To leave a part of the page alone, add `translate="no"` or `data-alifbo="off"` to it.

## WordPress

Download [uch-alifbo-wordpress.zip](https://github.com/Dostonbek-dot/uch-alifbo/releases/latest/download/uch-alifbo-wordpress.zip) and upload it under Plugins > Add New Plugin > Upload Plugin. It needs WordPress 6.5 or newer.

The settings page has the names to keep, what a first-time visitor sees and the place of the switcher. `[alifbo]` puts the switcher in your header or on a page. The WordPress search works in all three alphabets.

## With a bundler

```
npm install --allow-git=root github:Dostonbek-dot/uch-alifbo
```

npm 12 needs `--allow-git=root` because the package comes from GitHub.

```js
import { start } from 'uch-alifbo';

const alifbo = start({ keep: ['My Brand'] });
alifbo.stop(); // puts the page back
```

Colours are CSS variables: `--alifbo-background`, `--alifbo-text`, `--alifbo-active`, `--alifbo-active-text`, `--alifbo-border`, `--alifbo-radius`, `--alifbo-font`.

## What it changes, and what it does not

- It changes text, the page title, and `placeholder`, `title`, `alt` and `aria-label`. Text that appears later is converted too.
- It never touches links, code or form values. Text a visitor types stays as it is too, except in a [search form](#search).
- It keeps brands and foreign words: Google, Windows, YouTube, links, email addresses.
- It leaves elements in another language alone, if they have a `lang` attribute.
- Switching back restores the original text exactly.
- On a site with several languages it hides when `<html lang>` is not Uzbek.
- It runs in the visitor's browser. No text is sent anywhere.

Search engines see your original text, unless you set `data-initial`.

## Search

A visitor who types `şahar` or `шаҳар` should find `shahar`. In a normal search form (`<input type="search">`) the text is turned into your site's alphabet when the form is sent. For a search box with your own code:

```js
uchAlifbo.toSite('şahar'); // 'shahar' on a site in the 1995 alphabet
uchAlifbo.searchKey('шаҳар') === uchAlifbo.searchKey('Shahar'); // true
```

## Check your fonts

You need Node 22 or newer, and there is nothing to install.

```
git clone https://github.com/Dostonbek-dot/uch-alifbo
node uch-alifbo/cli/index.js check https://example.uz
```

```
✗ Inter: no Ğ ğ Ş ş
    Cyrillic without Қ Ғ Ҳ қ ғ ҳ
```

It also reads an HTML, CSS, `.woff2`, `.woff`, `.ttf` or `.otf` file. `--json` prints JSON. The exit code is 1 when letters are missing, so it can run in CI.

The usual cause is a font loaded without its "latin-ext" subset. `Ö` and `Ç` are in the basic subset and `Ğ` and `Ş` are not, so a page can look right at first.

## Limits

- Cyrillic needs a dictionary for some words, and names are the hardest. Read your main pages in Cyrillic before you publish, and put names that come out wrong in `data-keep`.
- A foreign word made only of Uzbek letters is converted, unless it is in the [brand list](src/brands.js) or `data-keep`.
- Text in images, `<canvas>`, iframes and shadow DOM is not converted.
- The font check reads HTML and CSS. It does not see fonts that JavaScript adds.
- The file is about 39 KB gzipped, mostly the word list for Cyrillic.

## Development

```
npm install
npm test
npm run demo
npm run build:wordpress
```

The last command makes both download files in `dist`.

The conversion rules come from [lotin-kirill](https://github.com/diyorbek/lotin-kirill). Report a wrong word there if it is also wrong there, and here if it is about web pages, brands or fonts.

## Licence

MIT, and GPL-2.0-or-later for the WordPress plugin. `uch-alifbo.js` includes [lotin-kirill](https://github.com/diyorbek/lotin-kirill) and [anchorme](https://github.com/alexcorvi/anchorme.js), both MIT. The demo font is [Commissioner](https://github.com/kosbarts/Commissioner), under the [Open Font License](demo/fonts/OFL.txt).
