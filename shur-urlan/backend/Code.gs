/**
 * Шүр урлан — захиалга + төлбөрийн backend (Google Apps Script)
 * Сайт → create → Sheet мөр ("Төлөгдөөгүй") → QPay нэхэмжлэх → сайт 5 сек тутам check
 * Төлбөр орвол → "Төлөгдсөн ✓" → үйлчлүүлэгч (имэйлтэй бол) + эзэн рүү имэйл.
 * Админ самбар (/admin/): бүтээгдэхүүн, үнэ, тохиргоо Firestore-д → энэ скрипт тэндээс үнийг уншина.
 *   Зураг → Google Drive, захиалгын жагсаалт/явц → энэ Sheet. Ажилтныг Firebase ID token-оор шалгана.
 * Тохируулах заавар: SETUP.md, ADMIN-SETUP.md. Зөвхөн CONFIG-ийг засна.
 */
const CONFIG = {
  OWNER_EMAIL: 'ENDEE_GMAIL@gmail.com',   // шинэ/төлөгдсөн захиалгын мэдэгдэл очих хаяг
  BANK_NAME: '',                          // QPay ажиллахгүй үеийн гар шилжүүлгийн данс
  BANK_ACCOUNT: '',
  BANK_HOLDER: '',
  PHONE: '',                              // үйлчлүүлэгчид харагдах утас
  SHEET_NAME: 'Захиалга',
  SHIP_UB: 5000,                          // УБ доторх хүргэлт. Орон нутаг = унаанд тохирно (0)

  QPAY: {
    ENABLED: false,
    BASE: 'https://merchant.qpay.mn',     // туршилт: https://merchant-sandbox.qpay.mn
    USERNAME: '',
    PASSWORD: '',
    INVOICE_CODE: '',
    TEST_AMOUNT: 0,                       // 100 гэвэл бодит мөнгөөр 100₮-ийн туршилт. 0 = жинхэнэ дүн
  },
  SMS: { ENABLED: false, USERNAME: '', PASSWORD: '' },
};

// ---------- Админ самбар (нууц биш — сайтын config.js-тэй ижил) ----------
// PROJECT_ID хоосон бол доорх PRICES-ээр ажиллана.
const ADMIN = {
  PROJECT_ID: 'shur-urlan',
  API_KEY: 'AIzaSyAp-BHCBf7cJdoLDgFSZgmSDGZmOFmgyi0',
  OWNERS: ['uchrall.purevdorj@gmail.com'],
  DRIVE_FOLDER: 'Шүр урлан — бүтээгдэхүүний зураг',
};

// Нөөц үнэ: Firebase тохируулаагүй эсвэл түр ажиллахгүй үед. Үндсэн үнэ = админ самбар (Firestore).
// Олон үнэтэй (гэр бүлийн сет): размерын индексээр [Аав, Ээж, Хүүхэд].
const PRICES = {
  'black-gold':      { name: 'Алтан медальон',       price: 380000 },
  'white-tunic':     { name: 'Цагаан гялтгар',       price: 180000 },
  'peach-floral':    { name: 'Шаргал эрвээхэй',      price: 290000 },
  'lavender-floral': { name: 'Ногоон эмжээр',        price: 290000 },
  'mist-butterfly':  { name: 'Мананцар эрвээхэй',    price: 320000 },
  'family-queen':    { name: 'Хатан гэр бүлийн сет', prices: [350000, 380000, 180000], sizes: ['Аав', 'Ээж', 'Хүүхэд'] },
};
const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL'];

const HEADERS = ['Код', 'Огноо', 'Төлөв', 'Нэр', 'Утас', 'Утас 2', 'Имэйл', 'Бараа', 'Ширхэг', 'Барааны үнэ', 'Хүргэлт', 'Нийт',
  'Хүлээн авах', 'Дүүрэг', 'Хаяг', 'Тэмдэглэл', 'QPay invoice', 'Явц'];
const COL = { status: 3, invoice: 17, stage: 18 };
const STAGES = ['Шинэ', 'Бэлдэж байна', 'Хүргэлтэд гарсан', 'Хүргэсэн', 'Цуцалсан'];

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'create') return json(createOrder(d));
    if (d.action === 'check') return json(checkPaid(d.code));
    if (d.action === 'paid') return json(markPaid(d.code));
    // ---- админ самбар (Firebase нэвтрэлттэй) ----
    if (d.action === 'orders') { verifyStaff(d.token); return json({ ok: true, orders: listOrders() }); }
    if (d.action === 'stage') { verifyStaff(d.token); return json(setStage(d.code, d.stage)); }
    if (d.action === 'adminPaid') { const u = verifyStaff(d.token); return json(adminPaid(d.code, u.email)); }
    if (d.action === 'upload') { verifyStaff(d.token); return json(uploadImage(d)); }
    return json({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json({ ok: false, error: String(err && err.message || err) });
  }
}

function doGet(e) {
  if (e && e.parameter && e.parameter.qpay) {           // QPay callback
    try { checkPaid(e.parameter.qpay); } catch (err) { console.error(err); }
    return ContentService.createTextOutput('SUCCESS');
  }
  return json({ ok: true, service: 'shur-urlan-orders' });
}

// ---------- Захиалга ----------
function priceLines(items) {
  if (!Array.isArray(items) || !items.length || items.length > 30) throw new Error('bad items');
  const cat = catalog();
  return items.map(it => {
    const p = cat[it.id]; if (!p) throw new Error('bad item ' + it.id);
    const k = Math.max(0, Math.round(+it.k || 0)), q = Math.max(1, Math.min(20, Math.round(+it.q || 1)));
    const unit = p.prices ? p.prices[k] : p.price; if (!unit) throw new Error('bad size');
    const size = (p.sizes || SIZES)[k] || '';
    return { name: p.name, size: size, q: q, unit: unit, sum: unit * q };
  });
}

function createOrder(d) {
  if (d.website) throw new Error('bot');
  if (!d.name || String(d.name).trim().length < 2) throw new Error('missing name');
  const phone = String(d.phone || '').replace(/\D/g, '');
  if (!/^\d{8}$/.test(phone)) throw new Error('bad phone');
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) throw new Error('bad email');
  const deliv = d.method === 'deliv';
  if (deliv && (!d.district || !d.address)) throw new Error('missing address');

  const lines = priceLines(d.items);
  const sub = lines.reduce((a, l) => a + l.sum, 0);
  const ship = deliv && !d.countryside ? shipUB() : 0;
  const o = {
    name: String(d.name).trim(), phone: phone, phone2: String(d.phone2 || '').replace(/\D/g, ''), email: String(d.email || '').trim(),
    lines: lines, sub: sub, ship: ship, total: sub + ship, method: deliv ? 'Хүргүүлэх' : 'Очиж авах',
    district: deliv ? d.district : '', address: deliv ? d.address : '', countryside: !!d.countryside, note: d.note || '',
  };

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let code, sh;
  try {
    sh = sheet();
    code = uniqueCode(sh);
    sh.appendRow([code, new Date(), 'Төлөгдөөгүй', o.name, "'" + o.phone, o.phone2 ? "'" + o.phone2 : '', o.email,
      itemsText(o.lines), lines.reduce((a, l) => a + l.q, 0), o.sub, o.countryside ? 'Унаанд тохирно' : o.ship, o.total,
      o.method, o.district, o.address, o.note, '', 'Шинэ']);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }

  const memo = code + ' ' + o.name + ' ' + o.phone;
  let qpay = null;
  if (CONFIG.QPAY.ENABLED) {
    try { qpay = qpayInvoice(code, o, memo); }
    catch (qErr) { console.error('QPAY', qErr); }
    if (qpay) {
      try { setCell(code, COL.invoice, qpay.invoice_id); } catch (e) { console.error('SHEET', e); }
    }
  }
  if (!qpay) {
    // QPay байхгүй → гар шилжүүлэг. Эзэнд мэдэгдэнэ (төлөв: шалгах шаардлагатай)
    sendOwnerMail(o, code, '🆕 Шинэ захиалга (дансаар төлөх) ');
  }
  return {
    ok: true, code: code, total: o.total, sub: o.sub, ship: o.countryside ? null : o.ship,
    qpay: qpay && { invoice_id: qpay.invoice_id, qr_image: qpay.qr_image, short: qpay.qPay_shortUrl, urls: qpay.urls },
  };
}

function markPaid(code) {
  const r = findRow(code);
  if (String(r.row[2]).indexOf('Төлөгдсөн') !== 0) r.sh.getRange(r.i + 2, COL.status).setValue('Төлсөн гэж мэдэгдсэн — шалгах');
  try {
    MailApp.sendEmail(CONFIG.OWNER_EMAIL, '💰 ' + code + ' — ' + money(r.row[11]) + ' шилжүүлсэн гэж мэдэгдлээ',
      'Дансаа шалгаад Sheet дээр ' + code + '-ийн төлвийг "Төлөгдсөн ✓" болгоорой.\nГүйлгээний утга: ' + code + ' ' + r.row[3] + ' ' + String(r.row[4]));
  } catch (e) { console.error(e); }
  return { ok: true };
}

// ---------- QPay ----------
function qpayToken() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('qpay_token');
  if (hit) return hit;
  const r = UrlFetchApp.fetch(CONFIG.QPAY.BASE + '/v2/auth/token', {
    method: 'post', muteHttpExceptions: true,
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(CONFIG.QPAY.USERNAME + ':' + CONFIG.QPAY.PASSWORD) },
  });
  const j = JSON.parse(r.getContentText());
  if (!j.access_token) throw new Error('QPay auth: ' + r.getContentText());
  const ttl = Math.max(60, Math.min(21600, (j.expires_in ? (j.expires_in > 1e9 ? j.expires_in - Date.now() / 1000 : j.expires_in) : 3600) - 60));
  cache.put('qpay_token', j.access_token, Math.floor(ttl));
  return j.access_token;
}

function qpayFetch(path, body) {
  const r = UrlFetchApp.fetch(CONFIG.QPAY.BASE + path, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(body),
    headers: { Authorization: 'Bearer ' + qpayToken() }, muteHttpExceptions: true,
  });
  if (r.getResponseCode() >= 300) throw new Error('QPay ' + path + ': ' + r.getContentText());
  return JSON.parse(r.getContentText() || '{}');
}

function qpayInvoice(code, o, memo) {
  return qpayFetch('/v2/invoice', {
    invoice_code: CONFIG.QPAY.INVOICE_CODE,
    sender_invoice_no: code,
    invoice_receiver_code: o.phone,
    invoice_description: memo,
    amount: CONFIG.QPAY.TEST_AMOUNT > 0 ? CONFIG.QPAY.TEST_AMOUNT : Math.round(o.total),
    callback_url: ScriptApp.getService().getUrl() + '?qpay=' + code,
  });
}

// Сайт 5 сек тутам + QPay callback хоёулаа дуудна
function checkPaid(code) {
  const r = findRow(code);
  if (String(r.row[2]).indexOf('Төлөгдсөн') === 0) return { ok: true, paid: true };
  if (!CONFIG.QPAY.ENABLED || !r.row[16]) return { ok: true, paid: false };

  const j = qpayFetch('/v2/payment/check', { object_type: 'INVOICE', object_id: r.row[16], offset: { page_number: 1, page_limit: 100 } });
  const paid = (j.rows || []).some(p => p.payment_status === 'PAID');
  if (!paid) return { ok: true, paid: false };

  // Давхар имэйлээс сэргийлнэ
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (String(r.sh.getRange(r.i + 2, COL.status).getValue()).indexOf('Төлөгдсөн') === 0) return { ok: true, paid: true };
    r.sh.getRange(r.i + 2, COL.status).setValue('Төлөгдсөн ✓ (QPay)');
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }

  const o = rowToOrder(r.row);
  if (o.email) {
    try {
      MailApp.sendEmail({ to: o.email, subject: 'Шүр урлан — захиалга баталгаажлаа ' + code,
        htmlBody: paidMail(o, code), name: 'Шүр урлан', replyTo: CONFIG.OWNER_EMAIL });
    } catch (e) { console.error(e); }
  }
  sendOwnerMail(o, code, '✅ ТӨЛӨГДСӨН захиалга ');
  sms(o.phone, 'Shur Urlan: ' + code + ' zahialgiin tolbor ' + money(o.total) + ' orloo. Bid tantai udahgui holbogdono.');
  return { ok: true, paid: true };
}

// ---------- Админ самбар ----------
// Firebase ID token → имэйл → эзэн (OWNERS) эсвэл Firestore staff/{email}
function verifyStaff(token) {
  const F = ADMIN;
  if (!F.PROJECT_ID || !F.API_KEY) throw new Error('Firebase тохируулаагүй байна');
  if (!token) throw new Error('Нэвтэрнэ үү');
  const cache = CacheService.getScriptCache();
  const key = 'stf_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  const hit = cache.get(key); if (hit) return JSON.parse(hit);
  const r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + F.API_KEY, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: token }), muteHttpExceptions: true });
  const j = JSON.parse(r.getContentText() || '{}');
  if (!j.users || !j.users[0] || !j.users[0].email) throw new Error('Нэвтрэлт хүчингүй. Дахин нэвтэрнэ үү.');
  const email = String(j.users[0].email).toLowerCase();
  let role = F.OWNERS.map(e => e.toLowerCase()).indexOf(email) >= 0 ? 'owner' : null;
  if (!role) {
    const s = UrlFetchApp.fetch(fsBase() + 'staff/' + encodeURIComponent(email), { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
    if (s.getResponseCode() !== 200) throw new Error('no-access');
    const f = JSON.parse(s.getContentText()).fields || {};
    role = f.role && f.role.stringValue || 'staff';
  }
  const u = { email: email, role: role };
  cache.put(key, JSON.stringify(u), 300);
  return u;
}
function fsBase() { return 'https://firestore.googleapis.com/v1/projects/' + ADMIN.PROJECT_ID + '/databases/(default)/documents/'; }
function fsVal(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return +v.integerValue;
  if ('doubleValue' in v) return +v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fsVal);
  if ('mapValue' in v) { const o = {}; const f = v.mapValue.fields || {}; Object.keys(f).forEach(k => o[k] = fsVal(f[k])); return o; }
  return null;
}
function fsGet(path) {
  const r = UrlFetchApp.fetch(fsBase() + path + (path.indexOf('?') < 0 ? '?' : '&') + 'key=' + ADMIN.API_KEY, { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('firestore ' + r.getResponseCode());
  return JSON.parse(r.getContentText() || '{}');
}
// Үнэ: Firestore products (2 мин cache) → алдаа/хоосон бол PRICES
function catalog() {
  if (!ADMIN.PROJECT_ID) return PRICES;
  const cache = CacheService.getScriptCache(), hit = cache.get('catalog');
  if (hit) return JSON.parse(hit);
  try {
    const j = fsGet('products?pageSize=300'), out = {};
    (j.documents || []).forEach(doc => {
      const f = fsVal({ mapValue: { fields: doc.fields || {} } }), id = doc.name.split('/').pop();
      if (f.visible === false || !f.prices || !f.prices.length) return;
      out[id] = { name: f.nameMn, prices: f.prices.map(Number), sizes: f.sizes };
    });
    if (!Object.keys(out).length) return PRICES;
    cache.put('catalog', JSON.stringify(out), 120);
    return out;
  } catch (e) { console.error('catalog', e); return PRICES; }
}
function shipUB() {
  if (!ADMIN.PROJECT_ID) return CONFIG.SHIP_UB;
  const cache = CacheService.getScriptCache(), hit = cache.get('shipUB');
  if (hit != null) return +hit;
  try { const j = fsGet('settings/site'), v = fsVal(j.fields && j.fields.shipUB); const n = v != null && v >= 0 ? +v : CONFIG.SHIP_UB; cache.put('shipUB', String(n), 120); return n; }
  catch (e) { return CONFIG.SHIP_UB; }
}
function listOrders() {
  const sh = sheet(); ensureHeaders(sh);
  const n = sh.getLastRow() - 1; if (n < 1) return [];
  const rows = sh.getRange(2, 1, n, HEADERS.length).getValues();
  return rows.filter(r => r[0]).reverse().slice(0, 500).map(r => ({
    code: r[0], date: r[1] instanceof Date ? r[1].toISOString() : String(r[1]), status: String(r[2]), name: r[3], phone: String(r[4]).replace(/^'/, ''),
    phone2: String(r[5] || '').replace(/^'/, ''), email: r[6], items: r[7], qty: +r[8] || 0, sub: +r[9] || 0, ship: r[10], total: +r[11] || 0,
    method: r[12], district: r[13], address: r[14], note: r[15], stage: STAGES.indexOf(r[17]) >= 0 ? r[17] : 'Шинэ' }));
}
function setStage(code, stage) {
  if (STAGES.indexOf(stage) < 0) throw new Error('bad stage');
  const sh = sheet(); ensureHeaders(sh);
  setCell(code, COL.stage, stage);
  return { ok: true };
}
// Дансаар шилжүүлсэн захиалгыг ажилтан баталгаажуулна → үйлчлүүлэгчид имэйл
function adminPaid(code, by) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let r;
  try {
    r = findRow(code);
    if (String(r.row[2]).indexOf('Төлөгдсөн') === 0) return { ok: true, already: true };
    r.sh.getRange(r.i + 2, COL.status).setValue('Төлөгдсөн ✓ (данс)');
    r.sh.getRange(r.i + 2, 16).setNote('Баталгаажуулсан: ' + by + ' · ' + new Date().toLocaleString());
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  const o = rowToOrder(r.row);
  if (o.email) {
    try { MailApp.sendEmail({ to: o.email, subject: 'Шүр урлан — захиалга баталгаажлаа ' + code, htmlBody: paidMail(o, code), name: 'Шүр урлан', replyTo: CONFIG.OWNER_EMAIL }); }
    catch (e) { console.error(e); }
  }
  sms(o.phone, 'Shur Urlan: ' + code + ' zahialgiin tolbor ' + money(o.total) + ' batalgaajlaa. Bid tantai udahgui holbogdono.');
  return { ok: true };
}
// Зураг → Drive хавтас (линктэй хүн үзнэ) → шууд URL
function uploadImage(d) {
  if (!d.data || d.data.length > 8000000) throw new Error('Зураг хэт том байна');
  const bytes = Utilities.base64Decode(d.data);
  const name = String(d.name || 'image').replace(/\.[^.]+$/, '').slice(0, 60) + '-' + Date.now() + '.jpg';
  const file = driveFolder().createFile(Utilities.newBlob(bytes, 'image/jpeg', name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, url: 'https://lh3.googleusercontent.com/d/' + file.getId(), id: file.getId() };
}
function driveFolder() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('DRIVE_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const it = DriveApp.getFoldersByName(ADMIN.DRIVE_FOLDER);
  const f = it.hasNext() ? it.next() : DriveApp.createFolder(ADMIN.DRIVE_FOLDER);
  props.setProperty('DRIVE_FOLDER_ID', f.getId());
  return f;
}
function ensureHeaders(sh) {
  if (sh.getLastColumn() < HEADERS.length) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#EFEAE2');
  }
}
// Нэг удаа editor дээр ажиллуулж Drive эрхийг зөвшөөрнө (Run → setupAdmin → Allow)
function setupAdmin() { ensureHeaders(sheet()); console.log('Drive folder: ' + driveFolder().getUrl()); console.log('catalog: ' + Object.keys(catalog()).join(', ')); }

// ---------- Mail ----------
function sendOwnerMail(o, code, prefix) {
  try {
    MailApp.sendEmail({ to: CONFIG.OWNER_EMAIL, subject: prefix + code + ' · ' + o.name + ' · ' + money(o.total),
      htmlBody: ownerMail(o, code), name: 'Шүр урлан сайт' });
  } catch (e) { console.error(e); }
}

function paidMail(o, code) {
  return '<div style="font-family:Montserrat,Arial,sans-serif;max-width:520px;margin:auto;color:#111">' +
    '<h2 style="margin:0 0 6px;font-family:Georgia,serif">Захиалга баталгаажлаа ✅</h2>' +
    '<p style="color:#6E6964;margin:0 0 20px">Сайн байна уу, ' + esc(o.name) + '. Таны төлбөр амжилттай орлоо.</p>' +
    '<div style="background:#111;color:#FAF8F4;border-radius:14px;padding:20px 22px">' +
      '<div style="font-size:12px;letter-spacing:.1em;color:#C2A06A">ЗАХИАЛГЫН КОД</div>' +
      '<div style="font-size:32px;font-weight:700;letter-spacing:.14em">' + code + '</div></div>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:20px">' + rowsHtml([
      ['Бараа', o.items], ['Хүлээн авах', o.method + (o.address ? ' — ' + o.district + ', ' + o.address : '')],
      ['Хүргэлт', o.shipTxt], ['Төлсөн', money(o.total)]]) + '</table>' +
    '<p style="color:#6E6964;font-size:13px;margin-top:24px">Бид 1–2 хоногийн дотор тантай холбогдож хүргэлтийг тохирно.' +
    (CONFIG.PHONE ? ' Асуух зүйл байвал ' + CONFIG.PHONE + ' руу залгаарай.' : '') + '</p></div>';
}

function ownerMail(o, code) {
  return '<div style="font-family:Arial,sans-serif;max-width:560px;color:#111"><h2>' + code + ' · ' + money(o.total) + '</h2>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px">' + rowsHtml([
      ['Нэр', o.name], ['Утас', o.phone + (o.phone2 ? ', ' + o.phone2 : '')], ['Имэйл', o.email || '—'],
      ['Бараа', o.items || itemsText(o.lines)], ['Барааны үнэ', money(o.sub)], ['Хүргэлт', o.shipTxt || (o.countryside ? 'Унаанд тохирно' : money(o.ship))],
      ['Нийт', money(o.total)], ['Хүлээн авах', o.method], ['Хаяг', o.address ? o.district + ', ' + o.address : '—'], ['Тэмдэглэл', o.note || '—'],
      ['Гүйлгээний утга', code + ' ' + o.name + ' ' + o.phone]]) + '</table></div>';
}

// ---------- SMS (заавал биш) ----------
function sms(phone, text) {
  const c = CONFIG.SMS;
  if (!c.ENABLED || !c.USERNAME || !phone) return false;
  let num = String(phone).replace(/\D/g, ''); if (num.length === 8) num = '976' + num;
  try {
    const r = UrlFetchApp.fetch('https://api.sms-gate.app/3rdparty/v1/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Basic ' + Utilities.base64Encode(c.USERNAME + ':' + c.PASSWORD) },
      payload: JSON.stringify({ textMessage: { text: text }, phoneNumbers: ['+' + num] }),
    });
    return r.getResponseCode() < 300;
  } catch (e) { console.error('SMS', e); return false; }
}

// ---------- helpers ----------
function itemsText(lines) { return lines.map(l => l.name + (l.size ? ' (' + l.size + ')' : '') + ' × ' + l.q).join(', '); }
function rowToOrder(r) {
  return { name: r[3], phone: String(r[4]), phone2: String(r[5] || ''), email: r[6], items: r[7], sub: +r[9], ship: r[10],
    shipTxt: typeof r[10] === 'number' ? (r[10] ? money(r[10]) : 'Үнэгүй') : String(r[10]), total: +r[11],
    method: r[12], district: r[13], address: r[14], note: r[15] };
}
function sheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(CONFIG.SHEET_NAME, 0);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#EFEAE2');
  }
  return sh;
}
function findRow(code) {
  if (!code) throw new Error('missing code');
  const sh = sheet();
  const rows = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), HEADERS.length).getValues();
  const i = rows.findIndex(r => r[0] === code);
  if (i < 0) throw new Error('not found');
  return { sh: sh, i: i, row: rows[i] };
}
function setCell(code, col, v) { const r = findRow(code); r.sh.getRange(r.i + 2, col).setValue(v); }
function uniqueCode(sh) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const used = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().flat() : [];
  let c;
  do { c = 'SU'; for (let i = 0; i < 4; i++) c += chars[Math.floor(Math.random() * chars.length)]; } while (used.indexOf(c) >= 0);
  return c;
}
function money(n) { return Math.round(+n).toLocaleString('en-US') + '₮'; }
function esc(s) { return String(s || '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m])); }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function rowsHtml(rows) {
  return rows.map(r => '<tr><td style="padding:7px 0;color:#6E6964;vertical-align:top">' + r[0] + '</td><td style="padding:7px 0;text-align:right;font-weight:600">' + esc(r[1]) + '</td></tr>').join('');
}
