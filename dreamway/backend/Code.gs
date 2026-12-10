/**
 * Мөрөөдлийн жим — QPay төлбөрийн backend (Google Apps Script)
 * Сайт (Firebase Auth) → энэ скрипт → QPay нэхэмжлэх → төлөгдвөл Firestore-д "paid" + имэйл.
 * Зөвхөн CONFIG-ийг засна. Тохируулах заавар: SETUP.md
 */
const CONFIG = {
  FIREBASE_PROJECT_ID: 'dream-way-a9618',      // Firebase → Project settings → Project ID
  FIREBASE_API_KEY: 'AIzaSyDWdPv_cee69F-o3NulAiQzZlhOKV2TF_c',         // Firebase web config-ийн apiKey (нууц биш)
  OWNER_EMAIL: 'ENDEE_GMAIL@gmail.com',
  PHONE: '8804-3323',
  SHEET_NAME: 'Төлбөр',
  QPAY: {
    BASE: 'https://merchant.qpay.mn',   // туршилт: https://merchant-sandbox.qpay.mn
    USERNAME: '',
    PASSWORD: '',
    INVOICE_CODE: '',
    TEST_AMOUNT: 0,     // 0 = жинхэнэ үнэ. Туршихдаа 100 гэж тавина.
  },
};

// Сервер өөрөө үнийг тооцно — сайтаас ирсэн дүнд итгэхгүй
const PRICES = { basic: 450000, intensive: 550000, online: 390000 };
const HEADERS = ['Код', 'Огноо', 'Төлөв', 'Нэр', 'Утас', 'Имэйл', 'Сургалт', 'Цаг', 'Дүн', 'QPay invoice', 'Төлсөн огноо'];

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const id = String(d.id || '').toUpperCase();
    if (!/^DW[A-Z0-9]{4}$/.test(id)) throw new Error('bad id');
    const who = verifyUser(d.idToken);
    if (d.action === 'invoice') return json(invoice(id, who));
    if (d.action === 'check') return json(checkPaid(id, who));
    return json({ ok: false, error: 'unknown action' });
  } catch (err) {
    console.error(err);
    return json({ ok: false, error: String(err.message || err) });
  }
}

function doGet(e) {
  // QPay callback: ?qpay=DWXXXX
  if (e && e.parameter && e.parameter.qpay) {
    try { checkPaid(String(e.parameter.qpay).toUpperCase(), null); } catch (err) { console.error(err); }
    return ContentService.createTextOutput('SUCCESS');
  }
  return json({ ok: true, service: 'dreamway-pay' });
}

// ---------- Firebase ----------
function verifyUser(idToken) {
  if (!idToken) throw new Error('Нэвтэрнэ үү');
  const r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + CONFIG.FIREBASE_API_KEY, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: idToken }), muteHttpExceptions: true });
  const j = JSON.parse(r.getContentText() || '{}');
  if (!j.users || !j.users[0]) throw new Error('Нэвтрэлт хүчингүй. Дахин нэвтэрнэ үү');
  return { uid: j.users[0].localId, email: j.users[0].email };
}

function fsUrl(id) {
  return 'https://firestore.googleapis.com/v1/projects/' + CONFIG.FIREBASE_PROJECT_ID + '/databases/(default)/documents/enrollments/' + id;
}
function fsGet(id) {
  const r = UrlFetchApp.fetch(fsUrl(id), { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() === 404) throw new Error('not found');
  if (r.getResponseCode() >= 300) throw new Error('Firestore: ' + r.getContentText());
  const f = JSON.parse(r.getContentText()).fields || {};
  const o = {};
  Object.keys(f).forEach(k => { const v = f[k]; o[k] = v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.timestampValue ?? v.booleanValue ?? null); });
  return o;
}
function fsPatch(id, data) {
  const fields = {}, mask = [];
  Object.keys(data).forEach(k => {
    mask.push('updateMask.fieldPaths=' + k);
    const v = data[k];
    fields[k] = v instanceof Date ? { timestampValue: v.toISOString() } : typeof v === 'number' ? { integerValue: String(v) } : v === null ? { nullValue: null } : { stringValue: String(v) };
  });
  const r = UrlFetchApp.fetch(fsUrl(id) + '?' + mask.join('&') + '&currentDocument.exists=true', {
    method: 'patch', contentType: 'application/json', payload: JSON.stringify({ fields: fields }),
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() >= 300) throw new Error('Firestore patch: ' + r.getContentText());
}

// ---------- Actions ----------
function invoice(id, who) {
  const en = fsGet(id);
  if (en.uid !== who.uid) throw new Error('forbidden');
  if (en.status === 'paid') return { ok: true, paid: true };
  const amount = (+en.price || PRICES[en.course]);
  if (!amount) throw new Error('bad course');

  // Нэг бүртгэлд нэг нэхэмжлэх (дахин нээхэд cache-ээс)
  const cache = CacheService.getScriptCache();
  const hit = cache.get('inv_' + id);
  if (hit) return { ok: true, paid: false, qpay: JSON.parse(hit), amount: amount };

  const inv = qpayFetch('/v2/invoice', {
    invoice_code: CONFIG.QPAY.INVOICE_CODE,
    sender_invoice_no: id + '-' + Date.now().toString(36),
    invoice_receiver_code: en.phone,
    invoice_description: id + ' ' + en.name + ' ' + en.phone,
    amount: CONFIG.QPAY.TEST_AMOUNT > 0 ? CONFIG.QPAY.TEST_AMOUNT : amount,
    callback_url: ScriptApp.getService().getUrl() + '?qpay=' + id,
  });
  const q = { invoice_id: inv.invoice_id, qr_image: inv.qr_image, urls: inv.urls };
  try { cache.put('inv_' + id, JSON.stringify(q), 3600); } catch (e) { /* хэт том бол cache-лэхгүй */ }

  try {
    PropertiesService.getScriptProperties().setProperty('inv_' + id, inv.invoice_id);
    const sh = sheet(); const row = findRow(sh, id);
    const vals = [id, new Date(), 'Төлөгдөөгүй', en.name, "'" + en.phone, en.email, en.courseName, en.time, amount, inv.invoice_id, ''];
    if (row) sh.getRange(row, 1, 1, vals.length).setValues([vals]); else sh.appendRow(vals);
  } catch (e) { console.error('SHEET', e); }
  return { ok: true, paid: false, qpay: q, amount: amount };
}

function checkPaid(id, who) {
  const en = fsGet(id);
  if (who && en.uid !== who.uid) throw new Error('forbidden');
  if (en.status === 'paid') return { ok: true, paid: true };
  const invId = PropertiesService.getScriptProperties().getProperty('inv_' + id);
  if (!invId) return { ok: true, paid: false };

  const j = qpayFetch('/v2/payment/check', { object_type: 'INVOICE', object_id: invId, offset: { page_number: 1, page_limit: 100 } });
  const paid = (j.rows || []).some(p => p.payment_status === 'PAID');
  if (!paid) return { ok: true, paid: false };

  // Сайтын шалгалт + QPay callback зэрэг ирж болно → давхар имэйлээс сэргийлнэ
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (fsGet(id).status === 'paid') return { ok: true, paid: true };
    fsPatch(id, { status: 'paid', paidAt: new Date(), paidBy: 'qpay' });
  } finally { lock.releaseLock(); }
  // Видео хичээл + Community-ийн эрхийг шууд нээнэ (админ самбар нээгдэхийг хүлээхгүй)
  try { syncAccess(en.uid); } catch (e) { console.error('ACCESS', e); }

  try { const sh = sheet(); const row = findRow(sh, id); if (row) { sh.getRange(row, 3).setValue('Төлөгдсөн ✓ (QPay)'); sh.getRange(row, 11).setValue(new Date()); } } catch (e) { console.error('SHEET', e); }
  try {
    MailApp.sendEmail({ to: en.email, subject: 'Мөрөөдлийн жим — төлбөр орлоо ' + id, htmlBody: paidMail(en, id), name: 'Мөрөөдлийн жим', replyTo: CONFIG.OWNER_EMAIL });
  } catch (e) { console.error(e); }
  try {
    MailApp.sendEmail({ to: CONFIG.OWNER_EMAIL, subject: '✅ Төлөгдсөн бүртгэл ' + id + ' · ' + en.name + ' · ' + en.courseName,
      htmlBody: ownerMail(en, id), name: 'Мөрөөдлийн жим сайт' });
  } catch (e) { console.error(e); }
  return { ok: true, paid: true };
}

// Тухайн сурагчийн төлөгдсөн бүх сургалтыг access/{uid}.courses руу бичнэ
function syncAccess(uid) {
  const base = 'https://firestore.googleapis.com/v1/projects/' + CONFIG.FIREBASE_PROJECT_ID + '/databases/(default)/documents';
  const auth = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
  const q = UrlFetchApp.fetch(base + ':runQuery', { method: 'post', contentType: 'application/json', headers: auth, muteHttpExceptions: true,
    payload: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'enrollments' }], where: { compositeFilter: { op: 'AND', filters: [
      { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: uid } } },
      { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'paid' } } }] } } } }) });
  if (q.getResponseCode() >= 300) throw new Error('runQuery: ' + q.getContentText());
  const courses = [];
  JSON.parse(q.getContentText()).forEach(r => { const c = r.document && r.document.fields && r.document.fields.course; if (c && courses.indexOf(c.stringValue) < 0) courses.push(c.stringValue); });
  const r = UrlFetchApp.fetch(base + '/access/' + encodeURIComponent(uid), { method: 'patch', contentType: 'application/json', headers: auth, muteHttpExceptions: true,
    payload: JSON.stringify({ fields: { courses: { arrayValue: { values: courses.map(c => ({ stringValue: c })) } }, updatedAt: { timestampValue: new Date().toISOString() } } }) });
  if (r.getResponseCode() >= 300) throw new Error('access patch: ' + r.getContentText());
}

// ---------- QPay ----------
function qpayToken() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('qpay_token');
  if (hit) return hit;
  const r = UrlFetchApp.fetch(CONFIG.QPAY.BASE + '/v2/auth/token', {
    method: 'post', muteHttpExceptions: true,
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(CONFIG.QPAY.USERNAME + ':' + CONFIG.QPAY.PASSWORD) } });
  const j = JSON.parse(r.getContentText());
  if (!j.access_token) throw new Error('QPay auth: ' + r.getContentText());
  const ttl = Math.max(60, Math.min(21600, (j.expires_in ? (j.expires_in > 1e9 ? j.expires_in - Date.now() / 1000 : j.expires_in) : 3600) - 60));
  cache.put('qpay_token', j.access_token, Math.floor(ttl));
  return j.access_token;
}
function qpayFetch(path, body) {
  const r = UrlFetchApp.fetch(CONFIG.QPAY.BASE + path, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(body),
    headers: { Authorization: 'Bearer ' + qpayToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() >= 300) throw new Error('QPay ' + path + ': ' + r.getContentText());
  return JSON.parse(r.getContentText() || '{}');
}

// Эхний тохиргоонд editor дээр сонгоод Run → зөвшөөрөл (Allow) өгнө, лог шалгана
function setupTest() {
  console.log('Firestore token OK:', !!ScriptApp.getOAuthToken());
  console.log('QPay token:', qpayToken().slice(0, 12) + '…');
  sheet();
  console.log('Бэлэн ✓');
}

// ---------- helpers ----------
function sheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(CONFIG.SHEET_NAME, 0);
    sh.appendRow(HEADERS); sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#E3EBF8');
  }
  return sh;
}
function findRow(sh, id) {
  if (sh.getLastRow() < 2) return 0;
  const i = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().flat().indexOf(id);
  return i < 0 ? 0 : i + 2;
}
function money(n) { return '₮' + Math.round(+n).toLocaleString('en-US'); }
function esc(s) { return String(s || '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m])); }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function rowsHtml(rows) {
  return rows.map(r => '<tr><td style="padding:6px 0;color:#4A5675">' + r[0] + '</td><td style="padding:6px 0;text-align:right;font-weight:700">' + esc(r[1]) + '</td></tr>').join('');
}
function paidMail(en, id) {
  return '<div style="font-family:Nunito,Arial,sans-serif;max-width:520px;margin:auto;color:#0F1B3D">' +
    '<h2 style="margin:0 0 6px">Төлбөр орлоо ✅</h2>' +
    '<p style="color:#4A5675;margin:0 0 20px">Сайн байна уу, ' + esc(en.name) + '. Таны сургалтын суудал баталгаажлаа. 화이팅!</p>' +
    '<div style="background:#123C8C;color:#fff;border-radius:14px;padding:20px 22px">' +
      '<div style="font-size:12px;letter-spacing:.08em;opacity:.7">БҮРТГЭЛИЙН КОД</div>' +
      '<div style="font-size:36px;font-weight:800;letter-spacing:.12em">' + id + '</div></div>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:20px">' + rowsHtml([
      ['Сургалт', en.courseName], ['Цаг', en.time], ['Төлсөн дүн', money((+en.price || PRICES[en.course]))]]) + '</table>' +
    '<p style="color:#4A5675;font-size:13px;margin-top:24px">Хичээлийн эхлэх өдрийг бид утсаар мэдэгдэнэ. Асуух зүйл байвал ' + CONFIG.PHONE + ' руу залгаарай.</p></div>';
}
function ownerMail(en, id) {
  return '<div style="font-family:Nunito,Arial,sans-serif;max-width:520px;color:#0F1B3D"><h2>Төлөгдсөн бүртгэл · ' + id + '</h2>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px">' + rowsHtml([
      ['Нэр', en.name], ['Утас', en.phone], ['Имэйл', en.email], ['Сургалт', en.courseName], ['Цаг', en.time],
      ['Түвшин', en.level], ['Дүн', money((+en.price || PRICES[en.course]))], ['Тэмдэглэл', en.note || '—']]) + '</table></div>';
}
