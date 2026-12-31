# uch-alifbo

Yangilangan lotin alifbosi [2027-yil 22-apreldan kuchga kiradi](https://lex.uz/uz/docs/-8548754): Sh, Ch, Oʻ, Gʻ oʻrniga Ş, Ç, Ö, Ğ yoziladi. Odamlar hali ancha vaqt uch xil alifboda oʻqib, yozib yuradi.

uch-alifbo veb-sayt uchun ikki ishni qiladi:

- Alifbo tugmasi: bir qator kod qoʻshasiz, sayt mehmoni matnni eski lotin, yangi lotin yoki kirill alifbosida oʻqiydi.
- Shrift tekshiruvi: bitta buyruq saytingiz shriftlarida yangi harflar bor-yoʻqligini aytadi.

[English](README.md)

![Bitta sahifa uch xil alifboda](docs/three-alphabets.png)

## Tugmani qoʻshish

[uch-alifbo.js](https://github.com/Dostonbek-dot/uch-alifbo/releases/latest/download/uch-alifbo.js) faylini yuklab oling, saytingizga joylang va shu qatorni qoʻshing:

```html
<script src="/uch-alifbo.js" defer data-keep="Brend nomi"></script>
```

Sayt qaysi alifboda yozilganini oʻzi aniqlaydi. Tugma chap pastki burchakda chiqadi. Boshqa joyda chiqishi uchun oʻsha yerga `<div data-uch-alifbo></div>` qoʻying.

- `data-keep`: oʻzgarmasligi kerak boʻlgan nomlar, vergul bilan.
- `data-initial`: birinchi marta kirgan odam koʻradigan alifbo: `latin1995`, `latin2026` yoki `cyrillic`.
- `translate="no"`: sahifaning shu qismi oʻzgarmaydi.

Havolalar, kod va serverga yuboriladigan qiymatlar oʻzgarmaydi. Oddiy qidiruv maydoniga (`<input type="search">`) mehmon qaysi alifboda yozsa ham, soʻz saytingiz alifbosiga oʻgirib qidiriladi. Matn hech qayerga yuborilmaydi.

## WordPress

[uch-alifbo-wordpress.zip](https://github.com/Dostonbek-dot/uch-alifbo/releases/latest/download/uch-alifbo-wordpress.zip) faylini yuklab oling va WordPress plaginlari boʻlimida oʻrnating. WordPress 6.5 yoki undan yangisi kerak. Sozlamalarda oʻzgarmaydigan nomlarni va tugma joyini tanlaysiz. Tugmani sayt tepasiga qoʻyish uchun oʻsha yerga `[alifbo]` deb yozing. Sayt qidiruvi uch alifboda ham ishlaydi.

## Shriftni tekshirish

Node 22 yoki undan yangisi kerak, boshqa hech narsa oʻrnatilmaydi.

```
git clone https://github.com/Dostonbek-dot/uch-alifbo
node uch-alifbo/cli/index.js check https://example.uz
```

Koʻpincha sabab bitta: shrift "latin-ext" qismisiz ulangan. `Ö` va `Ç` asosiy qismda bor, `Ğ` va `Ş` esa yoʻq.

## Bilib qoʻying

Kirillga oʻgirishda ayrim soʻzlar, ayniqsa ismlar va joy nomlari xato chiqishi mumkin. Saytni eʼlon qilishdan oldin asosiy sahifalarni kirillda oʻqib chiqing.

Toʻliq qoʻllanma: [README.md](README.md). Litsenziya: MIT.
