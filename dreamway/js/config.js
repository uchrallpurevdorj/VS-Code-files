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
  ADMINS: ['uchrall.purevdorj@gmail.com', 'buyanaa3266@gmail.com', 'muruudliinjim@gmail.com'],

  // Сургалтын анхны (default) мэдээлэл. Админ самбараас засвал Firestore-ийн `courses` цуглуулга үүнийг дарж бичнэ.
  // Үнэ нь firestore.rules-ийн priceOf()-тэй ижил байх ёстой (admin засвал rules автоматаар шинэ үнийг ашиглана).
  COURSES: {
    basic:     { name: 'EPS-TOPIK анхан шат',     price: 450000, lvl: 'Анхан шат',       kr: '가나다',   seats: 12, pop: false, lines: ['8 долоо хоног · 7 хоногт 5 өдөр', 'Өглөө 08:00–10:00', 'Цагаан толгойноос эхэлнэ'] },
    intensive: { name: 'Шалгалтын эрчимжүүлсэн', price: 550000, lvl: 'Эрчимжүүлсэн',    kr: '시험 준비', seats: 4,  pop: true,  lines: ['6 долоо хоног · өдөр бүр', 'Орой 18:30–21:00', '7 хоног бүр жишиг шалгалт'] },
    online:    { name: 'Онлайн + танхим',        price: 390000, lvl: 'Онлайн хосолсон', kr: '온라인',   seats: 20, pop: false, lines: ['10 долоо хоног · өөрийн хурдаар', 'Онлайн хичээл + 7 хоногт 2 танхим', 'Онлайн kEPS тест хязгааргүй'] },
  },
  // Сургалтын хугацаа тус бүрийн үнэ (админ самбараас засна)
  DURS: [{ m: 1, price: 300000 }, { m: 2, price: 550000 }, { m: 3, price: 750000 }, { m: 6, price: 1400000 }],
  PHONE: '8804-3323',
};
