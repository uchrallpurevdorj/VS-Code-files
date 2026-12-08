// Мөрөөдлийн жим — тохиргоо. Зөвхөн энэ файлыг засна (backend/SETUP.md-г үз).
window.DREAMWAY = {
  // Firebase console → Project settings → Your apps → Web app → firebaseConfig.
  // null байвал DEMO горим: бүх өгөгдөл зөвхөн энэ хөтөч дээр (localStorage) хадгалагдана.
  // Энэ мэдээлэл нууц биш (Firebase web config нь нийтэд ил байдаг), хамгаалалтыг firestore.rules хийнэ.
  FIREBASE: null,

  // Google Apps Script web app-ын /exec URL (QPay төлбөр). Хоосон бол QPay-гүй:
  // төлбөрийг админ гараар "Төлөгдсөн" болгоно.
  API_URL: '',

  // Админ хуудсанд нэвтрэх имэйлүүд (firestore.rules доторх жагсаалттай ижил байх ёстой).
  ADMINS: ['admin@demo.mn'],

  // Курсийн үнэ (сайтад харуулах). Жинхэнэ төлөх дүнг сервер (Code.gs PRICES) өөрөө тооцно.
  COURSES: {
    basic:     { name: 'EPS-TOPIK анхан шат',     price: 450000 },
    intensive: { name: 'Шалгалтын эрчимжүүлсэн', price: 550000 },
    online:    { name: 'Онлайн + танхим',        price: 390000 },
  },
  PHONE: '8804-3323',
};
