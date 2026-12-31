# uch-alifbo

Yangilangan lotin alifbosi 2027-yil 22-apreldan kuchga kiradi: Sh, Ch, Oʻ, Gʻ oʻrniga Ş, Ç, Ö, Ğ yoziladi. Odamlar hali ancha vaqt uch xil alifboda oʻqib, yozib yuradi.

uch-alifbo veb-sayt uchun ikki ishni qiladi:

- **Alifbo tugmasi.** Bir qator kod qoʻshasiz, sayt mehmoni matnni eski lotin, yangi lotin yoki kirill alifbosida oʻqiydi.
- **Shrift tekshiruvi.** Bitta buyruq saytingiz shriftlarida yangi harflar bor-yoʻqligini aytadi.

[English](README.md)

![Bitta sahifa uch xil alifboda](docs/three-alphabets.png)

## Tugmani qoʻshish

`npm install && npm run build` buyrugʻi `dist/uch-alifbo.js` faylini beradi. Uni saytingizga joylang va shu qatorni qoʻshing:

```html
<script src="/uch-alifbo.js" defer data-keep="Brend nomi"></script>
```

Sayt qaysi alifboda yozilganini oʻzi aniqlaydi. Tugma chap pastki burchakda chiqadi. Boshqa joyda chiqishi uchun oʻsha yerga `<div data-uch-alifbo></div>` qoʻying.

- `data-keep`: oʻzgarmasligi kerak boʻlgan nomlar, vergul bilan.
- `data-initial`: birinchi marta kirgan odam koʻradigan alifbo: `latin1995`, `latin2026` yoki `cyrillic`.
- `translate="no"`: sahifaning shu qismi oʻzgarmaydi.

Havolalar, kod, foydalanuvchi yozgan matn va serverga yuboriladigan qiymatlar oʻzgarmaydi. Matn hech qayerga yuborilmaydi.

## WordPress

`npm run build:wordpress` buyrugʻi `dist/uch-alifbo-wordpress.zip` faylini beradi. Uni WordPress plaginlari boʻlimida yuklang. Sozlamalarda oʻzgarmaydigan nomlarni va tugma joyini tanlaysiz. Tugmani sayt tepasiga qoʻyish uchun oʻsha yerga `[alifbo]` deb yozing. Sayt qidiruvi uch alifboda ham ishlaydi.

## Shriftni tekshirish

```
node cli/index.js check https://example.uz
```

Koʻpincha sabab bitta: shrift "latin-ext" qismisiz ulangan. `Ö` va `Ç` asosiy qismda bor, `Ğ` va `Ş` esa yoʻq.

## Bilib qoʻying

Kirillga oʻgirishda ayrim soʻzlar, ayniqsa ismlar va joy nomlari xato chiqishi mumkin. Saytni eʼlon qilishdan oldin asosiy sahifalarni kirillda oʻqib chiqing.

Toʻliq qoʻllanma: [README.md](README.md). Litsenziya: MIT.
