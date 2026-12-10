# Мөрөөдлийн жим — Account + QPay тохиргоо

```
Сайт ─▶ Firebase Auth (нэвтрэх) ─▶ Firestore (профайл, бүртгэл, тест)
     └▶ Apps Script (QPay) ─▶ төлөгдвөл Firestore "paid" + имэйл + Sheet
```

Одоо сайт **DEMO** горимд ажиллаж байна: өгөгдөл зөвхөн хөтөч дээр хадгалагдана.
Жинхэнэ систем болгохын тулд 3 алхам хийнэ.

## 1. Firebase (≈10 мин, үнэгүй)
1. console.firebase.google.com → **Add project** → нэр `dreamway` → Analytics унтраана → Create.
2. **Build → Authentication → Get started** → Sign-in method:
   - **Email/Password** → Enable → Save
   - **Google** → Enable → support email сонгоно → Save
   - **Settings → Authorized domains** → `uchralpurevdorj.com` нэмнэ.
3. **Build → Firestore Database → Create database** → байршил `asia-east1` (эсвэл ойрхон) → **production mode**.
4. Firestore → **Rules** таб → `firestore.rules` файлын агуулгыг бүтнээр нь хуулна →
   `ADMIN_GMAIL@gmail.com`-ийг админы Gmail-ээр солино → **Publish**.
5. ⚙️ **Project settings → General → Your apps → `</>` Web** → нэр `site` → Register.
   Гарч ирсэн `firebaseConfig { apiKey, authDomain, projectId, ... }`-г Claude-д явуулна
   (эсвэл `js/config.js` → `FIREBASE:` дээр тавина). Энэ мэдээлэл нууц биш.
6. `js/config.js` → `ADMINS: ['админы@gmail.com']` (rules-тэй ижил). Админ **Google-ээр** нэвтэрнэ.

## 2. QPay backend (Apps Script)
1. sheets.new → файлын нэр `Мөрөөдлийн жим — Төлбөр`.
2. Extensions → Apps Script → `Code.gs`-ийн агуулгыг хуулна (Claude бөглөсөн хувилбарыг явуулна).
3. ⚙️ Project Settings → **Show "appsscript.json"** ✓ → `appsscript.json`-ийг хуулна.
4. CONFIG: `FIREBASE_PROJECT_ID`, `FIREBASE_API_KEY`, `OWNER_EMAIL`, QPay мэдээлэл.
5. Дээрээс функц **setupTest** сонгоод ▶ Run → **Allow** (Firestore, QPay, Gmail зөвшөөрөл).
6. **Deploy → New deployment → Web app** → Execute as **Me**, Who has access **Anyone** → Deploy.
   `/exec` URL-ыг `js/config.js` → `API_URL:` дээр тавина.
   > Apps Script болон Firebase **нэг Google account** дээр байх ёстой (скрипт таны эрхээр Firestore-д бичнэ).

## QPay merchant авах (төвийн ажил — энэ нь хамгийн эхний алхам)
QPay нь тухайн **бизнесийн (төвийн) нэр дээр** банктай гэрээ хийж авдаг. Төв дараах банкны аль нэгтэй холбогдоно
(Хаан, Голомт, ХАС, Төрийн, ТДБ г.м. — одоо данс байгаа банкаараа хийвэл хамгийн хялбар):

> «QPay merchant (QPay V2 API) холбогдмоор байна. Вэбсайтаас нэхэмжлэх үүсгэж, төлбөрийг шалгах
> API-ийн **username, password, invoice_code**-оо өгнө үү. Эхлээд **sandbox** хувилбараар туршмаар байна.»

Банкнаас гурван зүйл авна → Claude-д **бүү явуул**, зөвхөн Apps Script CONFIG-д өөрөө бичнэ:

| Утга | Хаана бичих |
|---|---|
| username | `CONFIG.QPAY.USERNAME` |
| password | `CONFIG.QPAY.PASSWORD` |
| invoice_code | `CONFIG.QPAY.INVOICE_CODE` |

Дараа нь дээрх 2–3-р алхмыг хийнэ. Төлбөр орсон даруйд сурагчийн **видео хичээл + Community автоматаар нээгдэнэ**.

## 3. Турших
1. `TEST_AMOUNT: 100` → redeploy (✏️ → New version) → утсаар 100₮ төлж үзнэ.
2. Миний хуудас → «Төлөгдсөн ✓», имэйл ирсэн, Sheet-д мөр нэмэгдсэн эсэхийг шалгана.
3. `TEST_AMOUNT: 0` → redeploy.

## Дүрэм
- QPay нууц үг зөвхөн Apps Script CONFIG-д. **Repo-д хэзээ ч commit хийхгүй** (repo public).
- Үнэ 3 газар байна, өөрчлөхдөө гурвууланг нь солино: `js/config.js` COURSES, `firestore.rules` priceOf, `Code.gs` PRICES.
- QPay байхгүй үед админ «Төлөгдсөн болгох» товчоор гараар баталгаажуулна.
