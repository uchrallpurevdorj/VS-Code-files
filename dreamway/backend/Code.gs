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
// Бэлэн төлбөрийг баталгаажуулах эрхтэй админууд (js/config.js ADMINS-тай ижил)
const ADMIN_EMAILS = ['uchrall.purevdorj@gmail.com', 'buyanaa3266@gmail.com', 'muruudliinjim@gmail.com'];
const PRICES = { basic: 450000, intensive: 550000, online: 390000 };
const HEADERS = ['Код', 'Огноо', 'Төлөв', 'Нэр', 'Утас', 'Имэйл', 'Сургалт', 'Цаг', 'Дүн', 'QPay invoice', 'Төлсөн огноо', 'Төлсөн дүн'];

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const id = String(d.id || '').toUpperCase();
    if (!/^DW[A-Z0-9]{4}$/.test(id)) throw new Error('bad id');
    const who = verifyUser(d.idToken);
    if (d.action === 'invoice') return json(invoice(id, who, d.part === 'half' ? 'half' : 'full'));
    if (d.action === 'check') return json(checkPaid(id, who));
    if (d.action === 'cash') return json(cashRequest(id, who, d.part === 'half' ? 'half' : 'full'));
    if (d.action === 'cashok') return json(cashDecide(id, who, true));
    if (d.action === 'cashno') return json(cashDecide(id, who, false));
    return json({ ok: false, error: 'unknown action' });
  } catch (err) {
    console.error(err);
    return json({ ok: false, error: String(err.message || err) });
  }
}

function doGet(e) {
  // QPay callback: ?qpay=DWXXXX
  if (e && e.parameter && e.parameter.qpay) {
    const id = String(e.parameter.qpay).toUpperCase();
    if (/^DW[A-Z0-9]{4}$/.test(id)) { try { checkPaid(id, null); } catch (err) { if (String(err.message) === 'not found') orphan(id); else console.error(err); } }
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
  return { uid: j.users[0].localId, email: j.users[0].email, verified: j.users[0].emailVerified === true };
}

// Админ эрх: имэйл нь жагсаалтад байхаас гадна БАТАЛГААЖСАН байх ёстой
function isAdminUser(who) { return !!who.verified && ADMIN_EMAILS.indexOf(String(who.email || '').toLowerCase()) >= 0; }

function fsUrl(id) {
  return 'https://firestore.googleapis.com/v1/projects/' + CONFIG.FIREBASE_PROJECT_ID + '/databases/(default)/documents/enrollments/' + id;
}
function parseFields(f) {
  const o = {};
  Object.keys(f || {}).forEach(k => { const v = f[k]; o[k] = v.stringValue ?? (v.integerValue != null ? +v.integerValue : v.doubleValue ?? v.timestampValue ?? v.booleanValue ?? null); });
  return o;
}
function fsGet(id) {
  const r = UrlFetchApp.fetch(fsUrl(id), { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() === 404) throw new Error('not found');
  if (r.getResponseCode() >= 300) throw new Error('Firestore: ' + r.getContentText());
  return parseFields(JSON.parse(r.getContentText()).fields);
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
// Нийт үнэ, төлсөн дүн (хуучин бүртгэл: paidAmt байхгүй + төлөгдсөн = бүтнээр төлсөн)
function amounts(en) {
  const price = +en.price || PRICES[en.course] || 0;
  const paid = en.paidAmt != null ? +en.paidAmt : (en.status === 'paid' ? price : 0);
  return { price: price, paid: paid, balance: Math.max(0, price - paid) };
}

// Нэг бүртгэлд олон нэхэмжлэх үүсч болно (хагас → бүтэн сонголт солих). Бүгдийг нь хянана.
function getInvs(id) {
  const raw = PropertiesService.getScriptProperties().getProperty('inv_' + id);
  if (!raw) return [];
  try { const j = JSON.parse(raw); return Array.isArray(j) ? j : (j && j.k ? [j] : [{ k: String(raw) }]); } catch (e) { return [{ k: String(raw) }]; }
}
function setInvs(id, list) {
  const p = PropertiesService.getScriptProperties();
  if (list.length) p.setProperty('inv_' + id, JSON.stringify(list.slice(-6))); else p.deleteProperty('inv_' + id);
}
function addInv(id, k, amount, charge) {
  const old = getInvs(id).filter(x => x.k === k)[0];
  setInvs(id, getInvs(id).filter(x => x.k !== k).concat([{ k: k, amount: amount, c: charge, t: (old && old.t) || Date.now() }]));
}

function invoice(id, who, part) {
  let en = fsGet(id);
  if (en.uid !== who.uid) throw new Error('forbidden');
  if (getInvs(id).length) {
    const prev = checkPaid(id, who);
    if (prev.paid && prev.amount) return prev;
    en = fsGet(id);
  }
  const a = amounts(en);
  if (!a.price) throw new Error('bad course');
  if (a.balance <= 0) return { ok: true, paid: true, balance: 0 };
  // 'half' = нийт үнийн 50% (1000-д бүхэлчилнэ), 'full' = үлдэгдэл бүгд
  const half = Math.min(a.balance, Math.ceil(a.price / 2 / 1000) * 1000);
  const amount = part === 'half' ? half : a.balance;

  // Нэг (бүртгэл, төлсөн дүн, дүн)-д нэг нэхэмжлэх (дахин нээхэд cache-ээс)
  // Туршилтын дүн (TEST_AMOUNT) зөвхөн админ дансанд үйлчилнэ, сурагчид үргэлж жинхэнэ дүнгээр төлнө
  const charge = CONFIG.QPAY.TEST_AMOUNT > 0 && isAdminUser(who) ? CONFIG.QPAY.TEST_AMOUNT : amount;
  const key = CONFIG.QPAY.INVOICE_CODE + '_' + id + '_' + a.paid + '_' + amount + '_' + charge;
  const cache = CacheService.getScriptCache();
  const props = PropertiesService.getScriptProperties();
  const hit = cache.get('inv_' + key);
  if (hit && !props.getProperty('done_' + JSON.parse(hit).invoice_id)) { addInv(id, JSON.parse(hit).invoice_id, amount, charge); return { ok: true, paid: false, qpay: JSON.parse(hit), amount: amount, balance: a.balance - amount }; }

  const inv = qpayFetch('/v2/invoice', {
    invoice_code: CONFIG.QPAY.INVOICE_CODE,
    sender_invoice_no: id + '-' + Date.now().toString(36),
    invoice_receiver_code: en.phone,
    invoice_description: id + ' ' + en.name + ' ' + en.phone + (amount < a.price ? ' (хэсэг)' : ''),
    amount: charge,
    callback_url: ScriptApp.getService().getUrl() + '?qpay=' + id,
  });
  const q = { invoice_id: inv.invoice_id, qr_image: inv.qr_image, urls: inv.urls };
  try { cache.put('inv_' + key, JSON.stringify(q), 3600); } catch (e) { /* хэт том бол cache-лэхгүй */ }
  addInv(id, inv.invoice_id, amount, charge);

  try {
    const sh = sheet(); const row = findRow(sh, id);
    const vals = [id, new Date(), a.paid > 0 ? 'Хэсэгчлэн ✓ (үлд. ' + a.balance + ')' : 'Төлөгдөөгүй', en.name, "'" + en.phone, en.email, en.courseName + (en.months ? ' · ' + en.months + ' сар' : ''), en.time, a.price, inv.invoice_id, '', a.paid];
    if (row) sh.getRange(row, 1, 1, vals.length).setValues([vals]); else sh.appendRow(vals);
  } catch (e) { console.error('SHEET', e); }
  return { ok: true, paid: false, qpay: q, amount: amount, balance: a.balance - amount };
}

// ---------- Бэлнээр төлөх хүсэлт ----------
// Сурагч «Бэлнээр төлөх» дарна → хүсэлт хадгалагдаж эзэнд имэйл очно. Админ мөнгөө авсны дараа
// «Баталгаажуулах» дарахад QPay-тэй яг адил: эрх нээгдэнэ, Sheet шинэчлэгдэнэ, 2 имэйл явна.
function cashRequest(id, who, part) {
  const en = fsGet(id);
  if (en.uid !== who.uid) throw new Error('forbidden');
  const a = amounts(en);
  if (!a.price) throw new Error('bad course');
  if (a.balance <= 0) return { ok: true, paid: true, balance: 0 };
  const half = Math.min(a.balance, Math.ceil(a.price / 2 / 1000) * 1000);
  const amount = part === 'half' ? half : a.balance;
  fsPatch(id, { cashPart: part, cashAmt: amount, cashAt: new Date() });
  try {
    const sh = sheet(); const row = findRow(sh, id);
    const vals = [id, new Date(), 'Бэлэн төлбөр хүлээгдэж байна', en.name, "'" + en.phone, en.email, en.courseName + (en.months ? ' · ' + en.months + ' сар' : ''), en.time, a.price, '', '', a.paid];
    if (row) sh.getRange(row, 3).setValue('Бэлэн төлбөр хүлээгдэж байна'); else sh.appendRow(vals);
  } catch (e) { console.error('SHEET', e); }
  try {
    MailApp.sendEmail({ to: CONFIG.OWNER_EMAIL, subject: '💵 Бэлэн төлбөрийн хүсэлт ' + id + ' · ' + en.name + ' · ' + money(amount),
      htmlBody: '<div style="font-family:Arial,sans-serif;max-width:520px"><h2 style="margin:0 0 6px">Бэлнээр төлөх хүсэлт</h2><table style="width:100%;border-collapse:collapse;font-size:14px">' +
        rowsHtml([['Код', id], ['Нэр', en.name], ['Утас', en.phone], ['Сургалт', en.courseName + (en.months ? ' · ' + en.months + ' сар' : '')], ['Бэлнээр өгөх дүн', money(amount)], ['Үлдэгдэл', money(a.balance)]]) +
        '</table><p style="color:#4A5675;font-size:13px">Мөнгийг авсны дараа админ хуудас → Бүртгэл → «💵 Баталгаажуулах» дарна. Тэгснээр сурагчийн эрх нээгдэнэ.</p></div>', name: 'Мөрөөдлийн жим сайт' });
  } catch (e) { console.error(e); }
  return { ok: true, requested: true, amount: amount };
}
function cashDecide(id, who, ok) {
  if (!isAdminUser(who)) throw new Error('forbidden');
  const en = fsGet(id);
  if (!en.cashAmt) throw new Error('Бэлэн төлбөрийн хүсэлт олдсонгүй');
  if (!ok) {
    fsPatch(id, { cashPart: null, cashAmt: null, cashAt: null });
    try { const sh = sheet(); const row = findRow(sh, id); if (row) sh.getRange(row, 3).setValue(amounts(en).paid > 0 ? 'Хэсэгчлэн ✓' : 'Төлөгдөөгүй'); } catch (e) { console.error('SHEET', e); }
    return { ok: true, cancelled: true };
  }
  const res = settle(id, en, { k: 'cash_' + id + '_' + String(en.cashAt), amount: +en.cashAmt, by: 'cash' });
  fsPatch(id, { cashPart: null, cashAmt: null, cashAt: null });
  return res;
}

function checkPaid(id, who) {
  const en = fsGet(id);
  if (who && en.uid !== who.uid) throw new Error('forbidden');
  const a0 = amounts(en);
  const list = getInvs(id);
  if (!list.length) return { ok: true, paid: a0.balance <= 0 && a0.price > 0, balance: a0.balance };
  const props = PropertiesService.getScriptProperties();
  let result = null;
  for (const ref of list) {
    if (props.getProperty('done_' + ref.k)) { setInvs(id, getInvs(id).filter(x => x.k !== ref.k)); continue; }
    let j;
    try { j = qpayFetch('/v2/payment/check', { object_type: 'INVOICE', object_id: ref.k, offset: { page_number: 1, page_limit: 100 } }); }
    catch (e) { console.error('CHECK', ref.k, e); continue; }
    const rows = (j.rows || []).filter(p => p.payment_status === 'PAID');
    if (!rows.length) continue;
    // Нэхэмжилснээс бага орсон бол орсон дүнгээр л тооцож, эзэнд мэдэгдэнэ
    const got = rows.reduce((n, p) => n + (parseFloat(p.payment_amount) || 0), 0);
    if (got > 0 && ref.c && got < ref.c) {
      alertOwner('Дутуу төлбөр ' + id, 'Нэхэмжилсэн ' + money(ref.c) + ', орсон ' + money(got) + '. Бүртгэл ' + id + ' · ' + en.name + ' · ' + en.phone);
      ref.amount = Math.round(got);
    }
    const r = settle(id, en, ref);
    if (r) result = r;
  }
  if (result) return result;
  const cur = amounts(fsGet(id));
  return { ok: true, paid: false, balance: cur.balance };
}

function alertOwner(subject, text) {
  console.error('ALERT', subject, text);
  try { MailApp.sendEmail({ to: CONFIG.OWNER_EMAIL, subject: '⚠️ ' + subject, htmlBody: '<p style="font-family:Arial,sans-serif">' + esc(text) + '</p>', name: 'Мөрөөдлийн жим сайт' }); } catch (e) { console.error(e); }
}

// ---------- Нөхөж шалгах (trigger: 10 минут тутам) ----------
// Callback ирээгүй, сурагч хуудсаа хаасан ч орсон төлбөр заавал бүртгэгдэнэ.
// Сүүлийн 2 цагийн нэхэмжлэхийг удаа бүр, хуучныг цагт нэг шалгана. 7 хоногоос хуучныг сүүлчийн удаа шалгаад хаяна.
function reconcile() {
  const props = PropertiesService.getScriptProperties(), all = props.getProperties(), now = Date.now(), HOUR = 3600000;
  Object.keys(all).filter(k => /^inv_DW[A-Z0-9]{4}$/.test(k)).forEach(k => {
    const id = k.slice(4);
    let list = getInvs(id);
    if (list.some(x => !x.t)) { list = list.map(x => Object.assign({ t: now }, x)); setInvs(id, list); }
    if (!list.length) return;
    const age = now - Math.max.apply(null, list.map(x => x.t));
    if (age > 2 * HOUR && new Date(now).getMinutes() >= 10) return;
    try {
      checkPaid(id, null);
      if (age > 7 * 24 * HOUR) setInvs(id, []);
    } catch (e) {
      if (String(e.message) === 'not found') orphan(id); else console.error('RECONCILE', id, e);
    }
  });
}
// Бүртгэл нь устсан нэхэмжлэхэд мөнгө орсон бол эзэнд мэдэгдэнэ
function orphan(id) {
  const props = PropertiesService.getScriptProperties();
  getInvs(id).forEach(ref => {
    try {
      const j = qpayFetch('/v2/payment/check', { object_type: 'INVOICE', object_id: ref.k, offset: { page_number: 1, page_limit: 100 } });
      if ((j.rows || []).some(p => p.payment_status === 'PAID') && !props.getProperty('done_' + ref.k)) {
        props.setProperty('done_' + ref.k, '1');
        alertOwner('Устсан бүртгэлд төлбөр орсон ' + id, money(ref.c || ref.amount) + ' орсон боловч бүртгэл ' + id + ' олдсонгүй. QPay-ээс төлөгчийг шалгаад буцаах эсвэл дахин бүртгэнэ үү. Нэхэмжлэх ' + ref.k);
        setInvs(id, getInvs(id).filter(x => x.k !== ref.k));
      }
    } catch (e) { console.error('ORPHAN', id, e); }
  });
  const left = getInvs(id);
  if (left.length && Date.now() - Math.max.apply(null, left.map(x => x.t || 0)) > 7 * 24 * 3600000) setInvs(id, []);
}

// Суудал: анхны төлбөр орох бүрт сургалтын үлдсэн суудлыг 1-ээр бууруулна (courses/{key} баримт байвал; админ засах боломжтой)
function seatTake(course) {
  try {
    if (!/^[a-z0-9]{3,16}$/.test(String(course || ''))) return;
    const url = fsBase() + '/courses/' + course, h = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
    const r = UrlFetchApp.fetch(url, { headers: h, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return;
    const f = JSON.parse(r.getContentText()).fields || {};
    const n = Math.max(0, (+(f.seats && f.seats.integerValue) || 0) - 1);
    UrlFetchApp.fetch(url + '?updateMask.fieldPaths=seats&currentDocument.exists=true', { method: 'patch', contentType: 'application/json', payload: JSON.stringify({ fields: { seats: { integerValue: String(n) } } }), headers: h, muteHttpExceptions: true });
  } catch (e) { console.error('SEATS', e); }
}

// Төлөгдсөн нэг нэхэмжлэхийг ХОЁР удаа тооцохгүй, давхар имэйл явуулахгүй
function settle(id, en, ref) {
  const props = PropertiesService.getScriptProperties();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let a, now, first;
  try {
    const cur = fsGet(id);
    a = amounts(cur);
    if (props.getProperty('done_' + ref.k)) return { ok: true, paid: true, amount: ref.amount, balance: a.balance };
    now = Math.min(a.balance, Math.round(+ref.amount || a.balance));
    first = cur.status !== 'paid';
    if (now > 0) {
      const patch = { status: 'paid', paidAmt: a.paid + now, paidAt: new Date(), paidBy: ref.by || 'qpay' };
      if (cur.cashAmt) { patch.cashPart = null; patch.cashAmt = null; patch.cashAt = null; }
      const firstPay = !cur.startAt;
      if (firstPay) patch.startAt = new Date();
      fsPatch(id, patch);
      props.setProperty('done_' + ref.k, '1'); // дараагийн алхам тасарсан ч дахин тооцохгүй
      // Идэвхтэй сургалтаа сунгаж байгаа бол суудал дахин хасахгүй
      let renew = false;
      try { renew = firstPay && listPaid(cur.uid).some(x => x.id !== id && x.course === cur.course && x.startAt && isActive(x)); } catch (e) { console.error('RENEW', e); }
      if (firstPay && !renew) seatTake(cur.course);
    }
    props.setProperty('done_' + ref.k, '1');
    setInvs(id, getInvs(id).filter(x => x.k !== ref.k));
  } finally { lock.releaseLock(); }
  const extra = Math.round(+ref.amount || 0) - now;
  if (extra > 0) alertOwner('Илүү төлбөр ' + id, money(extra) + ' илүү орсон (давхар төлсөн эсвэл аль хэдийн баталгаажсан). Сурагчид буцаана уу: ' + en.name + ' · ' + en.phone + ' · нэхэмжлэх ' + ref.k);
  if (!(now > 0)) return { ok: true, paid: true, amount: 0, balance: 0 };
  const balance = a.balance - now;
  // Видео хичээл + Community-ийн эрхийг шууд нээнэ (суудал баталгаажсан үеэс)
  try { syncAccess(en.uid); } catch (e) { console.error('ACCESS', e); }

  try { const sh = sheet(); const row = findRow(sh, id); if (row) { sh.getRange(row, 3).setValue(balance > 0 ? 'Хэсэгчлэн ✓ (үлд. ' + balance + ')' : 'Төлөгдсөн ✓ (' + (ref.by === 'cash' ? 'Бэлэн' : 'QPay') + ')'); sh.getRange(row, 11).setValue(new Date()); sh.getRange(row, 12).setValue(a.paid + now); } } catch (e) { console.error('SHEET', e); }
  try {
    MailApp.sendEmail({ to: en.email, subject: 'Мөрөөдлийн жим — төлбөр орлоо ' + id, htmlBody: paidMail(en, id, now, balance, first), name: 'Мөрөөдлийн жим', replyTo: CONFIG.OWNER_EMAIL });
  } catch (e) { console.error(e); }
  try {
    MailApp.sendEmail({ to: CONFIG.OWNER_EMAIL, subject: (balance > 0 ? '💵 Хэсэгчилсэн төлбөр ' : '✅ Төлөгдсөн бүртгэл ') + id + ' · ' + en.name + ' · ' + en.courseName,
      htmlBody: ownerMail(en, id, now, balance), name: 'Мөрөөдлийн жим сайт' });
  } catch (e) { console.error(e); }
  return { ok: true, paid: true, amount: now, balance: balance };
}

// ---------- Эрхийн хугацаа ----------
// Эрх = төлсөн хэсэг × (хугацаа × 30 хоног) + админы нэмсэн хоног. Хугацаагүй (хуучин) бүртгэл хязгааргүй.
function accessUntil(en) {
  if (!en.startAt || !en.months) return null;
  const a = amounts(en); if (!(a.price > 0)) return null;
  const f = Math.min(1, a.paid / a.price);
  const days = Math.round(f * en.months * 30) + (+en.extraDays || 0);
  // Сунгалт бол өмнөх хугацаа дуусахаас үргэлжилнэ (from)
  return new Date(Math.max(new Date(en.startAt).getTime(), en.from || 0) + days * 86400000);
}
// Нэг сурагчийн нэг сургалтын бүртгэлүүдийг дарааллаар нь залгана (js/store.js-ийн DW.chain-тэй ижил)
function chain(list) {
  const last = {};
  list.filter(e => e.startAt && e.months).sort((a, b) => new Date(a.startAt) - new Date(b.startAt)).forEach(e => {
    const k = e.uid + '|' + e.course, p = last[k];
    if (p) { const u = accessUntil(p); if (u && u.getTime() > new Date(e.startAt).getTime()) e.from = u.getTime(); p.next = true; }
    last[k] = e;
  });
  return list;
}
function isActive(en, now) { const u = accessUntil(en); return !u || u > (now || new Date()); }

function fsBase() { return 'https://firestore.googleapis.com/v1/projects/' + CONFIG.FIREBASE_PROJECT_ID + '/databases/(default)/documents'; }
function authHdr() { return { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }; }
// Төлөгдсөн бүртгэлүүд (uid өгвөл зөвхөн түүний)
function listPaid(uid) {
  const filters = [{ fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'paid' } } }];
  if (uid) filters.push({ fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: uid } } });
  const q = UrlFetchApp.fetch(fsBase() + ':runQuery', { method: 'post', contentType: 'application/json', headers: authHdr(), muteHttpExceptions: true,
    payload: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'enrollments' }], where: { compositeFilter: { op: 'AND', filters: filters } } } }) });
  if (q.getResponseCode() >= 300) throw new Error('runQuery: ' + q.getContentText());
  return chain(JSON.parse(q.getContentText()).filter(r => r.document).map(r => { const o = parseFields(r.document.fields); o.id = r.document.name.split('/').pop(); return o; }));
}
function writeAccess(uid, courses) {
  const r = UrlFetchApp.fetch(fsBase() + '/access/' + encodeURIComponent(uid), { method: 'patch', contentType: 'application/json', headers: authHdr(), muteHttpExceptions: true,
    payload: JSON.stringify({ fields: { courses: { arrayValue: { values: courses.map(c => ({ stringValue: c })) } }, updatedAt: { timestampValue: new Date().toISOString() } } }) });
  if (r.getResponseCode() >= 300) throw new Error('access patch: ' + r.getContentText());
}
// Тухайн сурагчийн ИДЭВХТЭЙ (хугацаа дуусаагүй) сургалтуудыг access/{uid}.courses руу бичнэ
function syncAccess(uid) {
  const courses = [];
  listPaid(uid).forEach(en => { if (isActive(en) && courses.indexOf(en.course) < 0) courses.push(en.course); });
  writeAccess(uid, courses);
}

// ---------- Өдөр бүр автоматаар (trigger): эрх дууссан хүнийг хасах + сануулга ----------
// Нэг удаа editor дээр setupTriggers-ийг Run хийнэ → өдөр бүр 09:00-д dailyCheck ажиллана
function setupTriggers() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'dailyCheck').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('dailyCheck').timeBased().everyDays(1).atHour(9).create();
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'reconcile').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('reconcile').timeBased().everyMinutes(10).create();
  console.log('dailyCheck: өдөр бүр 09:00 ✓ · reconcile: 10 минут тутам ✓');
}
function dailyCheck() {
  const now = new Date(), DAY = 86400000;
  const list = listPaid();
  const byUid = {}, notes = [];
  list.forEach(en => {
    if (!en.uid) return;
    (byUid[en.uid] = byUid[en.uid] || []);
    if (isActive(en, now)) byUid[en.uid].push(en.course);
    const u = accessUntil(en);
    if (!u || en.next) return; // сунгасан бол хуучин бүртгэлд сануулга явуулахгүй
    const left = Math.ceil((u.getTime() - now.getTime()) / DAY);
    const stage = u <= now ? 'x' : left <= 1 ? '1' : left <= 3 ? '3' : left <= 7 ? '7' : '';
    const prev = en.remind || '';
    if (stage === prev) return;
    const order = { '': 0, '7': 1, '3': 2, '1': 3, 'x': 4 };
    try {
      if (stage && order[stage] > order[prev]) {
        MailApp.sendEmail({ to: en.email, subject: remindSubject(stage, left), htmlBody: remindMail(en, stage, left, u), name: 'Мөрөөдлийн жим', replyTo: CONFIG.OWNER_EMAIL });
        notes.push([en.name, en.phone, en.courseName, stage === 'x' ? 'эрх дууссан' : left + ' өдрийн дараа дуусна', money(amounts(en).balance)]);
      }
      fsPatch(en.id, { remind: stage });
    } catch (e) { console.error('REMIND', en.id, e); }
  });
  // access/{uid}: идэвхтэй сургалтаар шинэчилнэ (дууссан бол хасагдана)
  Object.keys(byUid).forEach(uid => { try { writeAccess(uid, byUid[uid].filter((c, i, a) => a.indexOf(c) === i)); } catch (e) { console.error('ACCESS', uid, e); } });
  // Төлбөр дууссан (идэвхтэй бүртгэлгүй болсон) хүмүүсийн access-ийг цэвэрлэнэ
  try {
    const r = UrlFetchApp.fetch(fsBase() + '/access?pageSize=300', { headers: authHdr(), muteHttpExceptions: true });
    ((JSON.parse(r.getContentText()).documents) || []).forEach(d => { const uid = d.name.split('/').pop(); if (!byUid[uid] && ((d.fields.courses || {}).arrayValue || {}).values) writeAccess(uid, []); });
  } catch (e) { console.error('CLEAN', e); }
  if (notes.length) {
    try { MailApp.sendEmail({ to: CONFIG.OWNER_EMAIL, subject: 'Мөрөөдлийн жим — эрх дуусах мэдэгдэл (' + notes.length + ')', name: 'Мөрөөдлийн жим сайт',
      htmlBody: '<div style="font-family:Arial,sans-serif;max-width:560px"><h3>Эрх дуусах гэж буй / дууссан сурагчид</h3><table style="width:100%;font-size:14px;border-collapse:collapse">' +
        notes.map(n => '<tr>' + n.map(x => '<td style="padding:5px 8px;border-bottom:1px solid #eee">' + esc(x) + '</td>').join('') + '</tr>').join('') + '</table></div>' }); } catch (e) { console.error(e); }
  }
}
function remindSubject(stage, left) { return stage === 'x' ? 'Мөрөөдлийн жим — сургалтын эрх дууслаа' : 'Мөрөөдлийн жим — сургалтын эрх ' + left + ' өдрийн дараа дуусна'; }
function remindMail(en, stage, left, until) {
  const a = amounts(en);
  const d = Utilities.formatDate(until, 'Asia/Ulaanbaatar', 'yyyy-MM-dd');
  const txt = stage === 'x'
    ? 'Таны «' + esc(en.courseName) + '» сургалтын эрх ' + d + '-нд дууссан тул видео хичээл, Community түр хаагдлаа.'
    : 'Таны «' + esc(en.courseName) + '» сургалтын эрх ' + d + ' (' + left + ' өдрийн дараа) дуусна.';
  const act = a.balance > 0
    ? 'Үлдэгдэл <b>' + money(a.balance) + '</b>-ийг төлөхөд эрх шууд үргэлжилнэ: «Миний хуудас» → Төлбөр → «Үлдэгдэл төлөх».'
    : 'Үргэлжлүүлэн суралцах бол сайтын «Миний хуудас» → «Сунгах» товчийг дарна уу.';
  return '<div style="font-family:Nunito,Arial,sans-serif;max-width:520px;margin:auto;color:#0F1B3D"><h2 style="margin:0 0 6px">' + (stage === 'x' ? 'Эрх дууслаа' : 'Эрх дуусах гэж байна') + '</h2>' +
    '<p style="color:#4A5675">Сайн байна уу, ' + esc(en.name) + '. ' + txt + '</p><p>' + act + '</p>' +
    '<p style="color:#4A5675;font-size:13px;margin-top:24px">Асуух зүйл байвал ' + CONFIG.PHONE + ' руу залгаарай. 화이팅!</p></div>';
}

// ---------- QPay ----------
function qpayToken() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('qpay_token_' + CONFIG.QPAY.USERNAME);
  if (hit) return hit;
  const r = UrlFetchApp.fetch(CONFIG.QPAY.BASE + '/v2/auth/token', {
    method: 'post', muteHttpExceptions: true,
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(CONFIG.QPAY.USERNAME + ':' + CONFIG.QPAY.PASSWORD) } });
  let j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) { /* JSON биш хариу */ }
  if (!j.access_token) throw new Error('QPay auth: ' + r.getContentText());
  const ttl = Math.max(60, Math.min(21600, (j.expires_in ? (j.expires_in > 1e9 ? j.expires_in - Date.now() / 1000 : j.expires_in) : 3600) - 60));
  cache.put('qpay_token_' + CONFIG.QPAY.USERNAME, j.access_token, Math.floor(ttl));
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
function paidMail(en, id, now, balance, first) {
  const a = amounts(en);
  const lead = balance > 0
    ? (first ? 'Таны эхний төлбөр орж, сургалтын суудал баталгаажлаа.' : 'Таны төлбөр орлоо.') + ' Үлдэгдэл ' + money(balance) + '-ийг сайтын «Миний хуудас» хэсгээс хүссэн үедээ төлнө.'
    : 'Төлбөр бүрэн төлөгдлөө. Таны сургалтын суудал баталгаажлаа. 화이팅!';
  return '<div style="font-family:Nunito,Arial,sans-serif;max-width:520px;margin:auto;color:#0F1B3D">' +
    '<h2 style="margin:0 0 6px">Төлбөр орлоо ✅</h2>' +
    '<p style="color:#4A5675;margin:0 0 20px">Сайн байна уу, ' + esc(en.name) + '. ' + lead + '</p>' +
    '<div style="background:#123C8C;color:#fff;border-radius:14px;padding:20px 22px">' +
      '<div style="font-size:12px;letter-spacing:.08em;opacity:.7">БҮРТГЭЛИЙН КОД</div>' +
      '<div style="font-size:36px;font-weight:800;letter-spacing:.12em">' + id + '</div></div>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:20px">' + rowsHtml([
      ['Сургалт', en.courseName + (en.months ? ' · ' + en.months + ' сар' : '')], ['Цаг', en.time], ['Одоо төлсөн', money(now)], ['Нийт үнэ', money(a.price)], ['Үлдэгдэл', money(balance)]]) + '</table>' +
    '<p style="color:#4A5675;font-size:13px;margin-top:24px">Хичээлийн эхлэх өдрийг бид утсаар мэдэгдэнэ. Асуух зүйл байвал ' + CONFIG.PHONE + ' руу залгаарай.</p></div>';
}
function ownerMail(en, id, now, balance) {
  const a = amounts(en);
  return '<div style="font-family:Nunito,Arial,sans-serif;max-width:520px;color:#0F1B3D"><h2>' + (balance > 0 ? 'Хэсэгчилсэн төлбөр' : 'Төлөгдсөн бүртгэл') + ' · ' + id + '</h2>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px">' + rowsHtml([
      ['Нэр', en.name], ['Утас', en.phone], ['Имэйл', en.email], ['Сургалт', en.courseName], ['Хугацаа', en.months ? en.months + ' сар' : '—'], ['Цаг', en.time],
      ['Түвшин', en.level], ['Одоо орсон', money(now)], ['Нийт үнэ', money(a.price)], ['Үлдэгдэл', money(balance)], ['Тэмдэглэл', en.note || '—']]) + '</table></div>';
}
