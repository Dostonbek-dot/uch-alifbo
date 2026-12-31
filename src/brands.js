// Names spelled only with Uzbek letters, which the rules would otherwise convert
// (Google -> Гоогле, Chrome -> Çrome). Words with w, a bare c, or a capital in the middle
// (Windows, Facebook, YouTube) are recognised without a list. Do not add a name that is
// also an Uzbek word, such as Uzum (grape) or Humo (a bird).
export const BRANDS = [
  'Adobe', 'Airbnb', 'Android', 'Apple', 'Behance', 'Bluetooth', 'Booking', 'Chrome', 'Dribbble', 'Figma',
  'Gemini', 'GitHub', 'Google', 'Honda', 'Huawei', 'Hyundai', 'iPhone', 'Java', 'Netflix', 'Oppo', 'Payme',
  'Philips', 'Photoshop', 'Pinterest', 'Porsche', 'Python', 'Realme', 'Reddit', 'Reels', 'Shopify', 'Shorts',
  'Skype', 'Sony', 'Spotify', 'Steam', 'Stories', 'Stripe', 'Toyota', 'Uber', 'Visa', 'Xiaomi', 'Zoom',
  'App Store', 'Apple Pay', 'Google Drive', 'Google Maps', 'Google Pay', 'Google Play', 'Play Market',
  'e-mail', 'email', 'online', 'offline',
];

// Only in capitals: "ai" and "ui" also begin Uzbek words
export const ABBREVIATIONS = ['AI', 'API', 'GPS', 'HTML', 'PDF', 'PHP', 'SEO', 'UI', 'USB', 'UX', 'VPN'];
