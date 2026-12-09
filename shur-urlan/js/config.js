// Шүр урлан — захиалга, төлбөрийн тохиргоо. Энэ файлыг л засна.
// Бараа, үнэ, салбар, текстийг админ самбараас (/admin/) засна. Энд байгаа нь анхны утга.
window.SU_CONFIG = {
  // Google Apps Script web app-ын /exec URL (backend/SETUP.md).
  // Хоосон бол ТЕСТ ГОРИМ: код дэлгэцэн дээр гарна, төлбөрийг дуурайна.
  API_URL: 'https://script.google.com/macros/s/AKfycbzy--xtfNZ9IsSqYDb1iweSOVqxbnqwENnF9mmIURDZZgVq27KDW1ZXQq-l-bbBb7jb/exec',

  // Firebase (админ самбар): Project settings → Your apps → Web app → firebaseConfig.
  // Хоосон (null) бол сайт суурь өгөгдлөөр, админ самбар ДЕМО горимоор (localStorage) ажиллана.
  // apiKey нь нууц биш — хамгаалалтыг backend/firestore.rules хийнэ.
  FIREBASE: { apiKey: 'AIzaSyAp-BHCBf7cJdoLDgFSZgmSDGZmOFmgyi0', authDomain: 'shur-urlan.firebaseapp.com', projectId: 'shur-urlan', appId: '1:522239155407:web:da6740211c9f4e9f106bba' },
  // Анхны эзэн(үүд). backend/firestore.rules болон Code.gs-ийн OWNERS-тэй ижил.
  OWNERS: ['uchrall.purevdorj@gmail.com'],

  SHIP_UB: 5000,   // Улаанбаатар доторх хүргэлт

  // Очиж авах салбар. "Очиж авах" сонгоход захиалгын хуудсанд харагдана.
  // ДЕМО: эзнээс бодит хаяг, цаг, утас авмагц солино. map = Google Maps холбоос.
  BRANCH: {
    name: 'Шүр урлан — үйлдвэр',
    address: 'Улаанбаатар хот (хаягийг удахгүй оруулна)',
    hours: 'Даваа–Бямба 10:00–19:00',
    phone: '',
    map: '',
  },

  // QPay ажиллахгүй үед гар шилжүүлгийн данс. Хоосон бол харагдахгүй.
  BANK: { name: 'Golomt Bank', account: 'MN430015002015213308', holder: 'УЧРАЛ ПҮРЭВДОРЖ' }, // демо: Учралын данс
};
