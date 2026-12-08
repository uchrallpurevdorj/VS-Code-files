// Шүр урлан — захиалга, төлбөрийн тохиргоо. Энэ файлыг л засна.
// Барааны үнэ: js/shared.js → PRODUCTS (price / prices). Backend-ийн PRICES-тэй ижил байх ёстой.
window.SU_CONFIG = {
  // Google Apps Script web app-ын /exec URL (backend/SETUP.md).
  // Хоосон бол ТЕСТ ГОРИМ: код дэлгэцэн дээр гарна, төлбөрийг дуурайна.
  API_URL: '',

  SHIP_UB: 5000,   // Улаанбаатар доторх хүргэлт

  // QPay ажиллахгүй үед гар шилжүүлгийн данс. Хоосон бол харагдахгүй.
  BANK: { name: '', account: '', holder: '' },
};
