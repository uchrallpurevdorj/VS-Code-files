/**
 * Ichiban Catering — захиалгын backend (Google Apps Script)
 * 1) Захиалгыг Google Sheet-д бүртгэнэ
 * 2) Үйлчлүүлэгчийн Gmail руу захиалгын код + төлбөрийн заавар илгээнэ
 * 3) Эзэмшигч рүү шинэ захиалгын мэдэгдэл илгээнэ
 * Тохируулах заавар: SETUP.md
 */
const CONFIG = {
  OWNER_EMAIL: 'ENDEE_TANII_GMAIL@gmail.com',   // шинэ захиалгын мэдэгдэл очих хаяг
  BANK_NAME: '[Банкны нэр]',
  BANK_ACCOUNT: '[0000 0000 00]',
  BANK_HOLDER: '[Данс эзэмшигчийн нэр]',
  PHONE: '8802-9415',
  SHEET_NAME: 'Захиалга',

  // QPay — гэрээ хийсний дараа QPay-ээс ирсэн мэдээллээ бичээд ENABLED: true болгоно.
  // Туршихдаа BASE-ийг 'https://merchant-sandbox.qpay.mn' болгоно.
  QPAY: {
    ENABLED: false,
    BASE: 'https://merchant.qpay.mn',
    USERNAME: '',
    PASSWORD: '',
    INVOICE_CODE: '',
    TEST_AMOUNT: 0,     // 0 = жинхэнэ 50% урьдчилгаа. Туршихдаа 100 гэж тавибал нэхэмжлэх 100₮ болно.
  },

  // SMS — Android утас gateway (sms-gate.app апп). Төлбөр ороход үйлчлүүлэгч рүү SMS очно.
  // Апп → Cloud Server асаах → Start Service → гарч ирсэн Username/Password-ыг энд бичнэ.
  SMS: {
    ENABLED: false,
    USERNAME: '',
    PASSWORD: '',
  },
};

const HEADERS = ['Код', 'Огноо (илгээсэн)', 'Төлөв', 'Нэр', 'Утас', 'Gmail', 'Сет', 'Хүний тоо', 'Нийт', 'Урьдчилгаа',
  'Арга хэмжээний огноо', 'Цаг', 'Байршил', 'Төрөл', 'Ширээ сандал', 'Нэмэлт хүсэлт'];

// Давхар захиалгаас сэргийлэх:
//  · нэг захиалга эхлэх цагаасаа SLOT_HOURS цаг эзэлнэ
//  · аль ч мөчид зэрэг MAX_AT_ONCE хүртэл захиалга давхцаж болно
//  · түүнээс илүүг сайт авахгүй — хэрэглэгч ажилтантай залгаж тохирно
//  · төлөгдөөгүй захиалга кодоо авснаас хойш HOLD_MIN минут цагаа түр барина
//  · захиалгыг цуцалбал Sheet дээр "Төлөв"-ийг "Цуцалсан" болгоход тэр цаг дахин нээгдэнэ
const BOOKING = { SLOT_HOURS: 4, MAX_AT_ONCE: 2, HOLD_MIN: 30 };

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'create') return json(createOrder(d));
    if (d.action === 'paid') return json(markPaid(d.code));
    if (d.action === 'check') return json(checkPaid(d.code));
    if (d.action === 'busy') return json({ ok: true, slotHours: BOOKING.SLOT_HOURS, max: BOOKING.MAX_AT_ONCE, busy: upcomingBusy() });
    if (/^staff/.test(d.action)) return json(staffApi(d));
    return json({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  // QPay төлбөр орох үед энэ URL-ыг дуудна (callback)
  if (e && e.parameter && e.parameter.qpay) {
    try { checkPaid(e.parameter.qpay); } catch (err) { console.error(err); }
    return ContentService.createTextOutput('SUCCESS');
  }
  // Үлдэгдлийн QPay callback
  if (e && e.parameter && e.parameter.qpayb) {
    try { balanceCheck(e.parameter.qpayb); } catch (err) { console.error(err); }
    return ContentService.createTextOutput('SUCCESS');
  }
  return json({ ok: true, service: 'ichiban-orders' });
}

function createOrder(d) {
  // Validate
  const req = ['name', 'phone', 'email', 'set', 'people', 'date', 'time', 'location', 'type'];
  for (const k of req) if (!d[k]) throw new Error('missing ' + k);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) throw new Error('bad email');
  if (+d.people < 15) throw new Error('min 15');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date) || mins(d.time) === null) throw new Error('bad date/time');
  // Дүнг сервер талд дахин тооцно (сайтаас ирсэн дүнд итгэхгүй)
  const PRICES = { 'SET 1': 39000, 'SET 2': 59000, 'SET 3': 79000 };
  if (!PRICES[d.set]) throw new Error('bad set');
  d.unit = PRICES[d.set];
  d.total = d.unit * Math.round(+d.people);
  d.deposit = d.total / 2;

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet();
    // Тэр өдөр ойрхон цагт өөр захиалга байвал авахгүй (lock дотор — хоёр хүн зэрэг илгээсэн ч давхардахгүй)
    let clash = [];
    try { clash = conflicts(activeBookings(sh), d.date, d.time); } catch (e) { console.error('CLASH', e); }
    if (clash.length) return { ok: false, error: 'busy', busy: clash };
    const code = uniqueCode(sh);
    sh.appendRow([code, new Date(), CONFIG.QPAY.ENABLED ? 'Төлөгдөөгүй' : 'Төлбөр хүлээгдэж байна', d.name, "'" + d.phone, d.email, d.set, +d.people,
      +d.total, +d.deposit, "'" + d.date, "'" + d.time, d.location, d.type, d.tables || '', d.note || '']);
    const memo = code + ' ' + d.name + ' ' + d.phone;

    // QPay асаалттай бол имэйл ЗӨВХӨН төлбөр орсны дараа очно (checkPaid).
    // QPay унтраалттай (гар шилжүүлэг) үед л одоо код илгээнэ.
    let emailed = false;
    if (!CONFIG.QPAY.ENABLED) {
      emailed = sendCustomerMail(d, code, memo);
      sendOwnerMail(d, code, memo, '🆕 Шинэ захиалга (төлбөр хүлээгдэж байна) ');
    }

    let qpay = null;
    if (CONFIG.QPAY.ENABLED) {
      try {
        qpay = qpayInvoice(code, d, memo);
      } catch (qErr) {
        console.error('QPAY', qErr);
        emailed = sendCustomerMail(d, code, memo);   // QPay ажиллахгүй бол гар шилжүүлгийн заавар явуулна
      }
      if (qpay) {
        try {
          sh.getRange(sh.getLastRow(), 17).setValue(qpay.invoice_id);
          if (!sh.getRange(1, 17).getValue()) sh.getRange(1, 17).setValue('QPay invoice').setFontWeight('bold').setBackground('#FBE6D2');
        } catch (e) { console.error('SHEET', e); }
      }
    }

    return {
      ok: true, code: code, emailed: emailed,
      qpay: qpay && { invoice_id: qpay.invoice_id, qr_image: qpay.qr_image, short: qpay.qPay_shortUrl, urls: qpay.urls },
    };
  } finally {
    lock.releaseLock();
  }
}

function markPaid(code) {
  if (!code) throw new Error('missing code');
  const sh = sheet();
  const codes = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues().flat();
  const i = codes.indexOf(code);
  if (i < 0) throw new Error('not found');
  sh.getRange(i + 2, 3).setValue('Төлсөн гэж мэдэгдсэн — шалгах');
  try {
    MailApp.sendEmail(CONFIG.OWNER_EMAIL, '💰 ' + code + ' урьдчилгаа шилжүүлсэн гэж мэдэгдлээ',
      'Захиалга ' + code + '-ийн урьдчилгаа орсон эсэхийг дансаа шалгаад Sheet дээр төлвийг "Баталгаажсан" болгоорой.');
  } catch (e) { console.error(e); }
  return { ok: true };
}

// ---------- Mail ----------
function sendCustomerMail(d, code, memo) {
  try {
    MailApp.sendEmail({ to: d.email, subject: 'Ichiban Catering — захиалгын код ' + code,
      htmlBody: customerMail(d, code, memo), name: 'Ichiban Catering', replyTo: CONFIG.OWNER_EMAIL });
    return true;
  } catch (e) { console.error(e); return false; }
}

function sendOwnerMail(d, code, memo, prefix) {
  try {
    MailApp.sendEmail({ to: CONFIG.OWNER_EMAIL, subject: prefix + code + ' · ' + d.name + ' · ' + d.people + ' хүн',
      htmlBody: ownerMail(d, code, memo), name: 'Ichiban сайт' });
  } catch (e) { console.error(e); }
}

// Sheet-ийн мөрөөс захиалгын объект
function rowToOrder(r) {
  return { name: r[3], phone: String(r[4]), email: r[5], set: r[6], people: r[7], total: r[8], deposit: r[9],
    date: fmtDate(r[10]), time: fmtTime(r[11]), location: r[12], type: r[13], tables: r[14], note: r[15] };
}

function paidMail(d, code) {
  return '<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:auto;color:#1A1816">' +
    '<h2 style="margin:0 0 6px">Захиалга баталгаажлаа ✅</h2>' +
    '<p style="color:#5E5D59;margin:0 0 20px">Сайн байна уу, ' + esc(d.name) + '. Таны урьдчилгаа амжилттай орлоо.</p>' +
    '<div style="background:#1A1816;color:#fff;border-radius:14px;padding:20px 22px">' +
      '<div style="font-size:12px;letter-spacing:.08em;color:#bbb">ЗАХИАЛГЫН КОД</div>' +
      '<div style="font-size:36px;font-weight:700;letter-spacing:.14em">' + code + '</div></div>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:20px">' + rowsHtml([
      ['Сет', d.set], ['Хүний тоо', d.people + ' хүн'], ['Огноо', d.date + ' ' + d.time], ['Байршил', d.location],
      ['Нийт дүн', money(d.total)], ['Төлсөн урьдчилгаа', money(d.deposit)], ['Үлдэгдэл', money(d.total - d.deposit)]]) + '</table>' +
    '<p style="color:#5E5D59;font-size:13px;margin-top:24px">Бид тантай удахгүй утсаар холбогдож дэлгэрэнгүйг тохирно. Асуух зүйл байвал ' + CONFIG.PHONE + ' руу залгаарай.</p>' +
    '</div>';
}

// ---------- QPay ----------
function qpayToken() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('qpay_token');
  if (hit) return hit;
  const r = UrlFetchApp.fetch(CONFIG.QPAY.BASE + '/v2/auth/token', {
    method: 'post',
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(CONFIG.QPAY.USERNAME + ':' + CONFIG.QPAY.PASSWORD) },
    muteHttpExceptions: true,
  });
  const j = JSON.parse(r.getContentText());
  if (!j.access_token) throw new Error('QPay auth: ' + r.getContentText());
  // Token-ийг хугацаа дуустал нэг л удаа авна (QPay-ийн шаардлага)
  const ttl = Math.max(60, Math.min(21600, (j.expires_in ? (j.expires_in > 1e9 ? j.expires_in - Date.now() / 1000 : j.expires_in) : 3600) - 60));
  cache.put('qpay_token', j.access_token, Math.floor(ttl));
  return j.access_token;
}

function qpayFetch(path, body) {
  const r = UrlFetchApp.fetch(CONFIG.QPAY.BASE + path, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(body),
    headers: { Authorization: 'Bearer ' + qpayToken() }, muteHttpExceptions: true,
  });
  const j = JSON.parse(r.getContentText() || '{}');
  if (r.getResponseCode() >= 300) throw new Error('QPay ' + path + ': ' + r.getContentText());
  return j;
}

function qpayInvoice(code, d, memo) {
  return qpayFetch('/v2/invoice', {
    invoice_code: CONFIG.QPAY.INVOICE_CODE,
    sender_invoice_no: code,
    invoice_receiver_code: d.phone,
    invoice_description: memo,
    amount: CONFIG.QPAY.TEST_AMOUNT > 0 ? CONFIG.QPAY.TEST_AMOUNT : Math.round(+d.deposit),
    callback_url: ScriptApp.getService().getUrl() + '?qpay=' + code,
  });
}

// Төлбөр орсон эсэхийг шалгана (сайт 5 сек тутам, QPay callback хоёулаа дууддаг)
function checkPaid(code) {
  if (!code) throw new Error('missing code');
  const sh = sheet();
  const rows = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 17).getValues();
  const i = rows.findIndex(r => r[0] === code);
  if (i < 0) throw new Error('not found');
  const row = rows[i];
  if (depositDone(row[2])) return { ok: true, paid: true };
  if (!CONFIG.QPAY.ENABLED || !row[16]) return { ok: true, paid: false };

  const j = qpayFetch('/v2/payment/check', { object_type: 'INVOICE', object_id: row[16], offset: { page_number: 1, page_limit: 100 } });
  const paid = (j.rows || []).some(p => p.payment_status === 'PAID');
  if (paid) {
    // Давхар имэйл явуулахаас сэргийлнэ (сайтын шалгалт + QPay callback зэрэг ирж болно)
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      if (depositDone(sh.getRange(i + 2, 3).getValue())) return { ok: true, paid: true };
      sh.getRange(i + 2, 3).setValue('Төлөгдсөн ✓ (QPay)');
      SpreadsheetApp.flush();
    } finally { lock.releaseLock(); }
    const o = rowToOrder(row);
    // Ховор тохиолдол: хугацаа (HOLD_MIN) өнгөрсний дараа төлсөн, хооронд нь өөр хүн тэр цагийг авсан бол эзэмшигчид анхааруулна
    let clash = false;
    try { clash = overbooked(activeBookings(sh), o.date, o.time); } catch (e) { console.error('CLASH', e); }
    try {
      MailApp.sendEmail({ to: o.email, subject: 'Ichiban Catering — захиалга баталгаажлаа ' + code,
        htmlBody: paidMail(o, code), name: 'Ichiban Catering', replyTo: CONFIG.OWNER_EMAIL });
    } catch (e) { console.error(e); }
    sendOwnerMail(o, code, code + ' ' + o.name + ' ' + o.phone, (clash ? '⚠️ ЦАГ ДАВХАРДСАН — шалгаарай · ' : '') + '✅ ТӨЛӨГДСӨН захиалга ');
    sms(String(row[4]), 'Ichiban Catering: ' + code + ' захиалгын урьдчилгаа ' + money(row[9]) + ' төлөгдлөө. ' +
      fmtDate(row[10]) + ' ' + fmtTime(row[11]) + ', ' + row[7] + ' хүн. Бид тантай удахгүй холбогдоно. ' + CONFIG.PHONE);
  }
  return { ok: true, paid: paid };
}

// ---------- Үлдэгдэл 50% (ажилтны хуудас: ichibancatering.com/staff/) ----------
// Ажилтан газар дээр нь захиалгын кодоо оруулна → үлдэгдлийг QPay QR, бэлэн эсвэл дансаар авна.
// PIN: Apps Script → Project Settings → Script Properties → STAFF_PIN (жишээ 4821). Кодонд бичихгүй.
const BAL = { INV: 18, STATUS: 19, TIME: 20 };   // Sheet-ийн баганууд (1-ээс)
const BAL_HEADERS = ['Үлдэгдэл invoice', 'Үлдэгдэл', 'Үлдэгдэл төлсөн цаг'];
const BAL_METHODS = { qpay: 'QPay', cash: 'Бэлэн', transfer: 'Данс' };

function depositDone(status) {
  const s = String(status || '');
  return s.indexOf('Төлөгдсөн') === 0 || s.indexOf('Бүрэн төлөгдсөн') === 0;
}
function fullDone(status) { return String(status || '').indexOf('Бүрэн төлөгдсөн') === 0; }
// Урьдчилгаа орсон уу (QPay, эсвэл эзэмшигч гараар баталгаажуулсан)
function depositOk(status) { return depositDone(status) || /Баталгаажсан/.test(String(status || '')); }

function staffAuth(pin) {
  const want = PropertiesService.getScriptProperties().getProperty('STAFF_PIN');
  if (!want) return 'pin_not_set';
  const c = CacheService.getScriptCache();
  const bad = +(c.get('staff_bad') || 0);
  if (bad >= 10) return 'pin_locked';                 // 15 минутад 10 буруу оролдлого → түр хаана
  if (String(pin || '') !== String(want)) { c.put('staff_bad', String(bad + 1), 900); return 'bad_pin'; }
  return '';
}

function staffApi(d) {
  const err = staffAuth(d.pin);
  if (err) return { ok: false, error: err };
  if (d.action === 'staffLogin') return { ok: true };
  const code = String(d.code || '').trim().toUpperCase();
  if (!code) return { ok: false, error: 'missing_code' };
  if (d.action === 'staffOrder') return staffOrder(code);
  if (d.action === 'staffQr') return balanceQr(code);
  if (d.action === 'staffCheck') return balanceCheck(code);
  if (d.action === 'staffManual') return balanceManual(code, d.method);
  return { ok: false, error: 'unknown action' };
}

function findRow(code) {
  const sh = sheet();
  const n = sh.getLastRow() - 1;
  if (n < 1) return null;
  const rows = sh.getRange(2, 1, n, BAL.TIME).getValues();
  const i = rows.findIndex(r => String(r[0]).toUpperCase() === code);
  return i < 0 ? null : { sh: sh, r: i + 2, row: rows[i] };
}
function balanceAmount(row) {
  return CONFIG.QPAY.TEST_AMOUNT > 0 ? CONFIG.QPAY.TEST_AMOUNT : Math.round(+row[8] - +row[9]);
}
function staffView(code, row) {
  const o = rowToOrder(row);
  return { ok: true, order: {
    code: code, name: o.name, phone: o.phone, set: o.set, people: o.people, date: o.date, time: o.time,
    location: o.location, type: o.type, tables: o.tables, note: o.note,
    total: +row[8], deposit: +row[9], balance: Math.round(+row[8] - +row[9]), charge: balanceAmount(row),
    status: String(row[2]), depositOk: depositOk(row[2]), full: fullDone(row[2]),
    paidWith: String(row[BAL.STATUS - 1] || ''), paidAt: fmtStamp(row[BAL.TIME - 1]),
  } };
}
function fmtStamp(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Ulaanbaatar', 'yyyy-MM-dd HH:mm') : String(v || ''); }

function staffOrder(code) {
  const f = findRow(code);
  if (!f) return { ok: false, error: 'not_found' };
  return staffView(code, f.row);
}

function balanceQr(code) {
  const f = findRow(code);
  if (!f) return { ok: false, error: 'not_found' };
  if (fullDone(f.row[2])) return { ok: true, paid: true };
  if (/Цуцал|Буцаа/i.test(String(f.row[2]))) return { ok: false, error: 'cancelled' };
  if (!depositOk(f.row[2])) return { ok: false, error: 'deposit_unpaid' };
  if (!CONFIG.QPAY.ENABLED) return { ok: false, error: 'qpay_off' };
  const prev = String(f.row[BAL.INV - 1] || '').split(',').filter(Boolean);
  const amount = balanceAmount(f.row);
  const inv = qpayFetch('/v2/invoice', {
    invoice_code: CONFIG.QPAY.INVOICE_CODE,
    sender_invoice_no: code + '-B' + (prev.length + 1),
    invoice_receiver_code: String(f.row[4]),
    invoice_description: code + ' үлдэгдэл ' + f.row[3],
    amount: amount,
    callback_url: ScriptApp.getService().getUrl() + '?qpayb=' + code,
  });
  // Өмнөх QR-ууд ч хүчинтэй хэвээр — бүгдийг нь шалгана
  prev.push(inv.invoice_id);
  balHeaders(f.sh);
  f.sh.getRange(f.r, BAL.INV).setValue(prev.join(','));
  return { ok: true, paid: false, amount: amount, qr_image: inv.qr_image, urls: inv.urls };
}

function balanceCheck(code) {
  const f = findRow(code);
  if (!f) return { ok: false, error: 'not_found' };
  if (fullDone(f.row[2])) return { ok: true, paid: true, method: String(f.row[BAL.STATUS - 1] || '') };
  const ids = String(f.row[BAL.INV - 1] || '').split(',').filter(Boolean);
  if (!CONFIG.QPAY.ENABLED || !ids.length) return { ok: true, paid: false };
  const paid = ids.some(id => {
    const j = qpayFetch('/v2/payment/check', { object_type: 'INVOICE', object_id: id, offset: { page_number: 1, page_limit: 100 } });
    return (j.rows || []).some(p => p.payment_status === 'PAID');
  });
  if (paid) markBalance(code, 'qpay');
  return { ok: true, paid: paid, method: paid ? 'QPay' : '' };
}

function balanceManual(code, method) {
  if (method !== 'cash' && method !== 'transfer') return { ok: false, error: 'bad_method' };
  const f = findRow(code);
  if (!f) return { ok: false, error: 'not_found' };
  if (/Цуцал|Буцаа/i.test(String(f.row[2]))) return { ok: false, error: 'cancelled' };
  markBalance(code, method);
  return { ok: true, paid: true, method: BAL_METHODS[method] };
}

// Нэг л удаа тэмдэглэж, нэг л удаа мэйл явуулна (QPay callback + хуудасны шалгалт зэрэг ирж болно)
function markBalance(code, method) {
  const label = BAL_METHODS[method];
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let f;
  try {
    f = findRow(code);
    if (!f || fullDone(f.row[2])) return false;
    balHeaders(f.sh);
    f.sh.getRange(f.r, 3).setValue('Бүрэн төлөгдсөн ✓ (' + label + ')');
    f.sh.getRange(f.r, BAL.STATUS).setValue(label + ' ✓');
    f.sh.getRange(f.r, BAL.TIME).setValue(new Date());
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  const o = rowToOrder(f.row), amount = Math.round(+f.row[8] - +f.row[9]);
  try {
    MailApp.sendEmail({ to: CONFIG.OWNER_EMAIL, name: 'Ichiban сайт',
      subject: '✅ БҮРЭН ТӨЛӨГДСӨН · ' + code + ' · ' + money(amount) + ' (' + label + ') · ' + o.name,
      htmlBody: '<div style="font-family:Inter,Arial,sans-serif;max-width:520px;color:#1A1816"><h2>Үлдэгдэл төлөгдлөө · ' + code + '</h2>' +
        '<table style="width:100%;border-collapse:collapse;font-size:14px">' + rowsHtml([
          ['Нэр', o.name], ['Утас', o.phone], ['Огноо', o.date + ' ' + o.time], ['Байршил', o.location],
          ['Нийт', money(o.total)], ['Урьдчилгаа', money(o.deposit)], ['Үлдэгдэл', money(amount)], ['Төлсөн арга', label],
          ['Анхаарах', method === 'qpay' ? 'QPay автоматаар баталгаажсан' : 'Ажилтан гараар тэмдэглэсэн — ' + (method === 'transfer' ? 'дансаа шалгаарай' : 'бэлэн мөнгөө тулгаарай')]]) +
        '</table></div>' });
  } catch (e) { console.error(e); }
  try {
    MailApp.sendEmail({ to: o.email, subject: 'Ichiban Catering — төлбөр бүрэн төлөгдлөө ' + code,
      name: 'Ichiban Catering', replyTo: CONFIG.OWNER_EMAIL,
      htmlBody: '<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:auto;color:#1A1816">' +
        '<h2 style="margin:0 0 6px">Төлбөр бүрэн төлөгдлөө ✅</h2>' +
        '<p style="color:#5E5D59;margin:0 0 20px">Сайн байна уу, ' + esc(o.name) + '. Ichiban Catering-ийг сонгосонд баярлалаа!</p>' +
        '<table style="width:100%;border-collapse:collapse;font-size:14px">' + rowsHtml([
          ['Захиалгын код', code], ['Огноо', o.date + ' ' + o.time], ['Нийт дүн', money(o.total)],
          ['Урьдчилгаа', money(o.deposit)], ['Үлдэгдэл (' + label + ')', money(amount)], ['Үлдэгдэл', '₮0']]) + '</table>' +
        '<p style="color:#5E5D59;font-size:13px;margin-top:24px">Арга хэмжээ дууссаны дараа бид тантай холбогдож хэрэгслээ авна. Асуух зүйл байвал ' + CONFIG.PHONE + ' руу залгаарай.</p></div>' });
  } catch (e) { console.error(e); }
  return true;
}

function balHeaders(sh) {
  try {
    if (!sh.getRange(1, BAL.INV).getValue()) {
      if (!sh.getRange(1, 17).getValue()) sh.getRange(1, 17).setValue('QPay invoice');
      sh.getRange(1, BAL.INV, 1, 3).setValues([BAL_HEADERS]);
      sh.getRange(1, 17, 1, 4).setFontWeight('bold').setBackground('#FBE6D2');
    }
  } catch (e) { console.error('HEAD', e); }
}

// ---------- SMS ----------
function sms(phone, text) {
  const c = CONFIG.SMS;
  if (!c.ENABLED || !c.USERNAME || !phone) return false;
  let num = String(phone).replace(/\D/g, '');
  if (num.length === 8) num = '976' + num;
  try {
    const r = UrlFetchApp.fetch('https://api.sms-gate.app/3rdparty/v1/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Basic ' + Utilities.base64Encode(c.USERNAME + ':' + c.PASSWORD) },
      payload: JSON.stringify({ textMessage: { text: text }, phoneNumbers: ['+' + num] }),
    });
    console.log('SMS', r.getResponseCode(), r.getContentText().slice(0, 200));
    return r.getResponseCode() < 300;
  } catch (e) { console.error('SMS', e); return false; }
}

// SMS-ийг гараар турших: editor дээр testSms-ийг сонгоод Run
function testSms() {
  const ok = sms(CONFIG.PHONE, 'Ichiban Catering: SMS туршилт амжилттай ✓');
  console.log(ok ? 'SMS илгээгдлээ' : 'SMS илгээгдсэнгүй — CONFIG.SMS шалга');
}

// ---------- Захиалгын цаг (давхардал) ----------
function mins(t) {
  const m = String(t || '').match(/(\d{1,2}):(\d{2})/);
  return m ? +m[1] * 60 + +m[2] : null;
}
function normDate(v) {
  if (v instanceof Date) return fmtDate(v);
  const s = String(v || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);   // m/d/yyyy
  if (m) return m[3] + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2);
  return s;
}
function isActive(status, created, now) {
  const s = String(status || '');
  if (/Цуцал|Буцаа|cancel/i.test(s)) return false;
  if (s.indexOf('Төлөгдсөн') === 0 || /Бүрэн төлөгдсөн|Баталгаажсан|Төлсөн гэж/.test(s)) return true;
  return created instanceof Date && now - created.getTime() < BOOKING.HOLD_MIN * 60000;
}
// Идэвхтэй захиалгуудын огноо, цаг (нэр, утас зэрэг хувийн мэдээлэлгүй)
function activeBookings(sh) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const raw = sh.getRange(2, 1, n, 3).getValues();
  const shown = sh.getRange(2, 11, n, 2).getDisplayValues();
  const now = Date.now(), out = [];
  raw.forEach((r, i) => {
    if (!r[0] || !isActive(r[2], r[1], now)) return;
    const date = normDate(shown[i][0]), t = mins(shown[i][1]);
    if (t !== null) out.push({ date: date, time: ('0' + Math.floor(t / 60)).slice(-2) + ':' + ('0' + t % 60).slice(-2) });
  });
  return out;
}
function sameDay(list, date) { return list.filter(b => b.date === date); }
// t цагаас эхлэх SLOT_HOURS цагийн хугацаанд зэрэг явагдах захиалгын хамгийн их тоо
function peakAt(times, t) {
  const G = BOOKING.SLOT_HOURS * 60;
  const pts = [t].concat(times.filter(b => b > t && b < t + G));
  return Math.max.apply(null, pts.map(p => times.filter(b => b <= p && p < b + G).length));
}
// Шинэ захиалга авч болохгүй бол давхцаж буй захиалгуудыг буцаана (болох бол хоосон)
function conflicts(list, date, time) {
  const t = mins(time), G = BOOKING.SLOT_HOURS * 60;
  const day = sameDay(list, date), times = day.map(b => mins(b.time));
  if (peakAt(times, t) < BOOKING.MAX_AT_ONCE) return [];
  return day.filter(b => Math.abs(mins(b.time) - t) < G);
}
// Төлөгдсөн захиалга (өөрөө жагсаалтад орсон) дүрэм зөрчсөн эсэх
function overbooked(list, date, time) {
  return peakAt(sameDay(list, date).map(b => mins(b.time)), mins(time)) > BOOKING.MAX_AT_ONCE;
}
function upcomingBusy() {
  const today = Utilities.formatDate(new Date(), 'Asia/Ulaanbaatar', 'yyyy-MM-dd');
  return activeBookings(sheet()).filter(b => b.date >= today)
    .sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
}

function fmtDate(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Ulaanbaatar', 'yyyy-MM-dd') : String(v); }
function fmtTime(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Ulaanbaatar', 'HH:mm') : String(v); }

// Кирилл → латин (SMS-д)
function latin(s) {
  const m = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'j',з:'z',и:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',ө:'u',п:'p',р:'r',с:'s',т:'t',у:'u',ү:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sh',ъ:'',ы:'y',ь:'i',э:'e',ю:'yu',я:'ya' };
  return String(s || '').split('').map(c => {
    const l = c.toLowerCase(), t = m[l];
    if (t === undefined) return c;
    return c === l ? t : t.charAt(0).toUpperCase() + t.slice(1);
  }).join('');
}

// ---------- helpers ----------
function sheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(CONFIG.SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#FBE6D2');
  }
  return sh;
}

function uniqueCode(sh) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const used = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().flat() : [];
  let c;
  do {
    c = 'IC';
    for (let i = 0; i < 4; i++) c += chars[Math.floor(Math.random() * chars.length)];
  } while (used.indexOf(c) >= 0);
  return c;
}

function money(n) { return '₮' + Math.round(+n).toLocaleString('en-US'); }
function esc(s) { return String(s || '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m])); }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function rowsHtml(rows) {
  return rows.map(r => '<tr><td style="padding:6px 0;color:#5E5D59">' + r[0] + '</td><td style="padding:6px 0;text-align:right;font-weight:600">' + esc(r[1]) + '</td></tr>').join('');
}

function customerMail(d, code, memo) {
  return '<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:auto;color:#1A1816">' +
    '<h2 style="margin:0 0 6px">Захиалга хүлээн авлаа 🍱</h2>' +
    '<p style="color:#5E5D59;margin:0 0 20px">Сайн байна уу, ' + esc(d.name) + '. Ichiban Catering-ийг сонгосонд баярлалаа.</p>' +
    '<div style="background:#1A1816;color:#fff;border-radius:14px;padding:20px 22px">' +
      '<div style="font-size:12px;letter-spacing:.08em;color:#bbb">ТАНЫ ЗАХИАЛГЫН КОД</div>' +
      '<div style="font-size:36px;font-weight:700;letter-spacing:.14em">' + code + '</div></div>' +
    '<h3 style="margin:24px 0 8px">Урьдчилгаа төлөх</h3>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px">' + rowsHtml([
      ['Шилжүүлэх дүн (50%)', money(d.deposit)], ['Банк', CONFIG.BANK_NAME], ['Дансны дугаар', CONFIG.BANK_ACCOUNT], ['Хүлээн авагч', CONFIG.BANK_HOLDER]]) + '</table>' +
    '<div style="border:2px dashed #E8862A;border-radius:12px;padding:14px 16px;margin-top:14px">' +
      '<div style="font-size:13px;color:#5E5D59">Гүйлгээний утга — яг ингэж бичнэ үү</div>' +
      '<div style="font-size:20px;font-weight:700;margin-top:4px">' + esc(memo) + '</div></div>' +
    '<h3 style="margin:24px 0 8px">Захиалгын мэдээлэл</h3>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px">' + rowsHtml([
      ['Сет', d.set], ['Хүний тоо', d.people + ' хүн'], ['Нийт дүн', money(d.total)], ['Огноо', d.date + ' ' + d.time],
      ['Байршил', d.location], ['Төрөл', d.type]]) + '</table>' +
    '<p style="color:#5E5D59;font-size:13px;margin-top:24px">Урьдчилгаа орсны дараа бид тантай утсаар холбогдож баталгаажуулна. Асуух зүйл байвал ' + CONFIG.PHONE + ' руу залгаарай.</p>' +
    '</div>';
}

function ownerMail(d, code, memo) {
  return '<div style="font-family:Inter,Arial,sans-serif;max-width:520px;color:#1A1816">' +
    '<h2>Шинэ захиалга · ' + code + '</h2>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px">' + rowsHtml([
      ['Нэр', d.name], ['Утас', d.phone], ['Gmail', d.email], ['Сет', d.set], ['Хүний тоо', d.people],
      ['Нийт', money(d.total)], ['Урьдчилгаа', money(d.deposit)], ['Огноо', d.date + ' ' + d.time],
      ['Байршил', d.location], ['Төрөл', d.type], ['Ширээ сандал', d.tables], ['Нэмэлт', d.note || '—'],
      ['Хүлээгдэж буй гүйлгээний утга', memo]]) + '</table></div>';
}
