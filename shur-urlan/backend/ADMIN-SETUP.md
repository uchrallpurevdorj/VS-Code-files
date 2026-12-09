# Шүр урлан — Админ самбар тохируулах

```
Админ самбар (/admin/) ──► Firebase Auth   (эзэн, ажилтны нэвтрэлт)
                      ──► Firestore       (products, settings/site, staff)  ◄── сайт уншина
                      ──► Apps Script     (захиалга Sheet, зураг Drive)    ◄── үнийг Firestore-оос
```

## 1. Firebase төсөл
1. console.firebase.google.com → **Create project** → `shur-urlan` (Analytics хэрэггүй).
2. **Build → Authentication → Get started → Email/Password → Enable**.
3. Authentication → **Settings → Authorized domains → Add** `uchralpurevdorj.com` (нууц үг сэргээх холбоос).
4. **Build → Firestore Database → Create database** → Production mode → байршил `asia-east2`.
5. Firestore → **Rules** → `backend/firestore.rules`-ийг бүтнээр нь хуулж тавина → **Publish**.
6. **Project settings → Your apps → Web (</>)** → нэр `shur-urlan-web` → `firebaseConfig`-ийг авна.

## 2. Эзний акаунт
Authentication → **Users → Add user** → эзний имэйл + нууц үг (эзэн өөрөө бичнэ).
Имэйл нь `firestore.rules → owners()`, `js/config.js → OWNERS`, `Code.gs → ADMIN.OWNERS` гурвуулаа ижил байна.

## 3. Сайт
`js/config.js` → `FIREBASE: { apiKey, authDomain, projectId, appId }`. apiKey нууц биш.

## 4. Apps Script
`Code.gs` → `ADMIN.PROJECT_ID`, `ADMIN.API_KEY` бөглөөд кодоо шинэчилнэ (CONFIG-т хүрэхгүй).
Editor дээр **Run → setupAdmin → Allow** (Drive эрх). Дараа нь **Deploy → Manage deployments → ✏️ → New version → Deploy**.

## 5. Анхны өгөгдөл
`/shur-urlan/admin/` → эзнээр нэвтрэх → Бүтээгдэхүүн → **"Одоогийн бүтээгдэхүүнийг оруулах"**.
Тохиргоо → салбарын хаяг, данс, текст → Хадгалах. Ажилтнууд → ажилтан нэмэх.

## Брэндийн эзэнд шилжүүлэхэд
- Эзний имэйлийг 3 газарт солино (дээрх 2-р алхам), эсвэл Ажилтнууд хэсгээс **Эзэн** эрхтэй нэмнэ.
- Захиалгын Sheet, зурагны Drive хавтас Uchral-ын акаунт дээр байна (managed service).
