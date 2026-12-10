// Мөрөөдлийн жим — тохиргоо. Зөвхөн энэ файлыг засна (backend/SETUP.md-г үз).
window.DREAMWAY = {
  // Firebase console → Project settings → Your apps → Web app → firebaseConfig.
  // null байвал DEMO горим: бүх өгөгдөл зөвхөн энэ хөтөч дээр (localStorage) хадгалагдана.
  // Энэ мэдээлэл нууц биш (Firebase web config нь нийтэд ил байдаг), хамгаалалтыг firestore.rules хийнэ.
  FIREBASE: {
    apiKey: 'AIzaSyDWdPv_cee69F-o3NulAiQzZlhOKV2TF_c',
    authDomain: 'dream-way-a9618.firebaseapp.com',
    projectId: 'dream-way-a9618',
    storageBucket: 'dream-way-a9618.firebasestorage.app',
    messagingSenderId: '9929945857',
    appId: '1:9929945857:web:b29fd77a9e71950388a100',
  },

  // Google Apps Script web app-ын /exec URL (QPay төлбөр). Хоосон бол QPay-гүй:
  // төлбөрийг админ гараар "Төлөгдсөн" болгоно.
  API_URL: 'https://script.google.com/macros/s/AKfycbwJ72JDvjRnKR_viCdg2nSTVTvPeTeUKDjBjjWi9xm9PkA0QoGcX3g_4zTm4aw6rQ_X/exec',

  // Админ хуудсанд нэвтрэх имэйлүүд (firestore.rules доторх жагсаалттай ижил байх ёстой).
  ADMINS: ['uchrall.purevdorj@gmail.com', 'buyanaa3266@gmail.com'],

  // Сургалтын үнэ (сайтад харуулах). Жинхэнэ төлөх дүнг сервер (Code.gs PRICES) өөрөө тооцно.
  COURSES: {
    basic:     { name: 'EPS-TOPIK анхан шат',     price: 450000 },
    intensive: { name: 'Шалгалтын эрчимжүүлсэн', price: 550000 },
    online:    { name: 'Онлайн + танхим',        price: 390000 },
  },
  PHONE: '8804-3323',
};
