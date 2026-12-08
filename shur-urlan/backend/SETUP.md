# Шүр урлан — захиалга, төлбөр тохируулах

```
Сайт ──▶ Apps Script (/exec) ──▶ Google Sheet "Захиалга"
              │                    └─ Төлөв: Төлөгдөөгүй → Төлөгдсөн ✓
              └─▶ QPay нэхэмжлэх ──▶ банкны апп / QR ──▶ төлбөр ормогц имэйл
```

## 1. Sheet + backend (10 мин)
1. **sheets.new** → нэр: "Шүр урлан захиалга".
2. **Extensions → Apps Script** → `Code.gs`-ийн агуулгыг устгаж, энэ хавтсын `Code.gs`-ийг бүтнээр нь тавина.
3. `CONFIG`-д `OWNER_EMAIL`, `PHONE`, дансны мэдээлэл (банк, данс, эзэмшигч) бичнэ.
4. `PRICES` — жинхэнэ үнээр солино. **Сайтын `js/shared.js` → PRODUCTS-ийн үнэтэй ижил байх ёстой.**
5. **Deploy → New deployment → ⚙️ Web app**, Execute as: **Me**, Who has access: **Anyone** → Deploy → Allow.
6. Гарсан `…/exec` URL-ыг `shur-urlan/js/config.js` → `API_URL`-д, дансыг `BANK`-д тавина.

Код өөрчилбөл: Deploy → Manage deployments → ✏️ → Version: **New version** → Deploy (URL өөрчлөгдөхгүй).

## 2. QPay
1. qpay.mn-тэй merchant гэрээ → **username, password, invoice_code** авна.
2. `CONFIG.QPAY`-д бичээд `ENABLED: true`, туршихдаа `TEST_AMOUNT: 100`.
3. Editor дээр **qpayToken**-ийг сонгоод **Run** → Allow (гадаад холболтын зөвшөөрөл).
4. New version-оор deploy → утаснаас 100₮ туршина → `TEST_AMOUNT: 0`.

QPay байхгүй үед: үйлчлүүлэгч дансаар шилжүүлж, "шилжүүлсэн" гэж мэдэгдэнэ. Та дансаа шалгаад Sheet дээр төлвийг **Төлөгдсөн ✓** болгоно.

## Имэйл
- QPay-ээр төлбөр орвол: үйлчлүүлэгч (имэйл бичсэн бол) + эзэн рүү.
- Төлөгдөөгүй захиалгад имэйл очихгүй (QPay асаалттай үед).
