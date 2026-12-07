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
};

const HEADERS = ['Код', 'Огноо (илгээсэн)', 'Төлөв', 'Нэр', 'Утас', 'Gmail', 'Сет', 'Хүний тоо', 'Нийт', 'Урьдчилгаа',
  'Арга хэмжээний огноо', 'Цаг', 'Байршил', 'Төрөл', 'Ширээ сандал', 'Нэмэлт хүсэлт'];

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'create') return json(createOrder(d));
    if (d.action === 'paid') return json(markPaid(d.code));
    return json({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  }
}

function doGet() { return json({ ok: true, service: 'ichiban-orders' }); }

function createOrder(d) {
  // Validate
  const req = ['name', 'phone', 'email', 'set', 'people', 'date', 'time', 'location', 'type'];
  for (const k of req) if (!d[k]) throw new Error('missing ' + k);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) throw new Error('bad email');
  if (+d.people < 15) throw new Error('min 15');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet();
    const code = uniqueCode(sh);
    sh.appendRow([code, new Date(), 'Төлбөр хүлээгдэж байна', d.name, "'" + d.phone, d.email, d.set, +d.people,
      +d.total, +d.deposit, d.date, d.time, d.location, d.type, d.tables || '', d.note || '']);
    const memo = code + ' ' + d.name + ' ' + d.phone;

    let emailed = false;
    try {
      MailApp.sendEmail({
        to: d.email,
        subject: 'Ichiban Catering — захиалгын код ' + code,
        htmlBody: customerMail(d, code, memo),
        name: 'Ichiban Catering',
        replyTo: CONFIG.OWNER_EMAIL,
      });
      emailed = true;
    } catch (mailErr) { console.error(mailErr); }

    try {
      MailApp.sendEmail({
        to: CONFIG.OWNER_EMAIL,
        subject: '🆕 Шинэ захиалга ' + code + ' · ' + d.name + ' · ' + d.people + ' хүн',
        htmlBody: ownerMail(d, code, memo),
        name: 'Ichiban сайт',
      });
    } catch (mailErr) { console.error(mailErr); }

    return { ok: true, code: code, emailed: emailed };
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
