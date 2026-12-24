const DW = window.DW;
const $ = s => document.querySelector(s);
const user = await DW.requireUser();
$('#loading').classList.add('hidden');
if (!DW.isAdmin) $('#deny').classList.remove('hidden');
else {
$('#app').classList.remove('hidden');

Object.entries(DW.courses).forEach(([k, c]) => $('#fCourse').insertAdjacentHTML('beforeend', `<option value="${k}">${DW.esc(c.name)}</option>`));
let EN = [], US = [], TE = new Set();

async function load() {
  [EN, US] = await Promise.all([DW.allEnrollments(), DW.allUsers()]);
  TE = new Set((await DW.listTeachers().catch(() => [])).map(t => t.uid));
  // Төлбөр төлөгдсөн бүртгэлээр видео хичээлийн эрхийг шинэчилнэ
  DW.syncAccess(EN).catch(e => console.warn('access', e));
  const paid = EN.filter(e => e.status === 'paid');
  $('#stU').textContent = US.length;
  $('#stE').textContent = EN.length;
  $('#stR').textContent = DW.money(EN.reduce((s, e) => s + DW.paidAmt(e), 0));
  $('#stP').textContent = EN.length - paid.length;
  draw();
  drawUsers();
  if (typeof drawPick === 'function') drawPick();
}

// Бүртгүүлсэн данс бүрийн сургалт, төлбөрийн төлөв
function uRows() {
  const by = {}; EN.forEach(e => (by[e.uid] = by[e.uid] || []).push(e));
  return US.map(u => {
    const en = by[u.uid] || [], paid = en.filter(e => e.status === 'paid').length;
    const adm = DW.isAdminEmail(u.email);
    return { ...u, en, paid, adm, teacher: TE.has(u.uid), st: adm ? 'admin' : TE.has(u.uid) ? 'teacher' : !en.length ? 'none' : paid ? 'paid' : 'unpaid' };
  });
}
function uFiltered() {
  const q = $('#uq').value.trim().toLowerCase(), f = $('#uf').value;
  return uRows().filter(u => (!f || u.st === f) && (!q || [u.name, u.email, u.phone].some(v => String(v || '').toLowerCase().includes(q))));
}
const UST = { admin: ['Админ', 'b-adm'], teacher: ['Багш', 'b-teach'], none: ['Бүртгэлгүй', 'b-none'], paid: ['Төлсөн', 'b-paid'], unpaid: ['Хүлээгдэж буй', 'b-unpaid'] };
function drawUsers() {
  const l = uFiltered();
  $('#uCnt').textContent = l.length === US.length ? US.length : `${l.length} / ${US.length}`;
  $('#users').innerHTML = l.map((u, i) => `<tr><td class="muted">${i + 1}</td><td><b>${DW.esc(u.name || '—')}</b></td><td>${DW.esc(u.email || '—')}</td>
    <td>${u.phone ? `<a href="tel:${DW.esc(u.phone)}">${DW.esc(u.phone)}</a>` : '—'}</td><td>${DW.date(u.createdAt)}</td>
    <td>${u.en.length ? DW.esc([...new Set(u.en.map(e => e.courseName))].join(', ')) + `<br><small class="muted">${DW.esc([u.en[0].months ? u.en[0].months + ' сар' : '', DW.money(u.en[0].price), DW.balance(u.en[0]) && u.en[0].status === 'paid' ? 'үлдэгдэл ' + DW.money(DW.balance(u.en[0])) : ''].filter(Boolean).join(' · '))}</small>` : '—'}</td>
    <td><span class="ubadge ${UST[u.st][1]}">${UST[u.st][0]}</span>${u.adm && u.teacher ? ' <span class="ubadge b-teach">Багш</span>' : ''}${u.adm || u.teacher ? (u.en.length ? ` <span class="ubadge ${u.paid ? 'b-paid' : 'b-unpaid'}">${u.paid ? 'Төлсөн' : 'Хүлээгдэж буй'}</span>` : '') : ''}</td>
    <td class="uact">${u.en[0] && u.en[0].status !== 'paid' ? `<button class="sbtn sbtn--ok" data-upay="${DW.esc(u.uid)}">Төлсөн болгох</button>` : ''}<button class="sbtn" data-uedit="${DW.esc(u.uid)}">Засах</button><button class="sbtn" data-teach="${DW.esc(u.uid)}">${u.teacher ? 'Багш эрх хасах' : 'Багш болгох'}</button>${u.adm ? '' : `<button class="sbtn sbtn--del" data-udel="${DW.esc(u.uid)}">Хасах</button>`}</td></tr>`).join('')
    || `<tr><td colspan="8" class="muted">${US.length ? 'Хайлтад тохирох данс алга' : 'Одоогоор бүртгүүлсэн данс алга'}</td></tr>`;
}
['#uq', '#uf'].forEach(s => $(s).addEventListener('input', drawUsers));
// Багш эрх: community-д pin/устгах, бүх видео хичээл үзэх (төлбөрийн мэдээлэл харахгүй)
// Данс засах / төлбөр шууд баталгаажуулах
Object.entries(DW.courses).forEach(([k, c]) => $('#umCourse').insertAdjacentHTML('beforeend', `<option value="${k}">${DW.esc(c.name)}</option>`));
let EU = null;
const closeM = () => { $('#uModal').classList.add('hidden'); EU = null; };
// Сонгосон сургалт, хугацаанаас хамаарсан шинэ үнэ (хугацаа өөрчлөгдөөгүй бол өмнөх үнэ хэвээр)
function umCalc() {
  const en = EU.en[0], course = $('#umCourse').value, months = +$('#umMonths').value || 0;
  const price = !course ? 0 : months ? (en && months === en.months ? +en.price : DW.tier(months)) : (en && en.course === course && !en.months ? +en.price : +DW.courses[course].price);
  const had = en ? DW.paidAmt(en) : 0;
  return { en, course, months, price, had, paidAmt: Math.min(had, price) };
}
function umDraw() {
  const { en, course, price, had } = umCalc(), paid = document.querySelector('[name=umPay]:checked').value === 'paid';
  $('#umMore').classList.toggle('hidden', !course);
  if (!course) return;
  let t = `Үнэ: ${DW.money(price)}`;
  if (en && price !== +en.price) t += ` (өмнө ${DW.money(en.price)})`;
  if (en && had) t += ` · Төлсөн ${DW.money(had)}`;
  if (had > price) t += ` · Илүү ${DW.money(had - price)}-ийг гараар буцаана`;
  else if (had && price > had) t += ` · Үлдэгдэл ${DW.money(price - had)}`;
  $('#umPrice').textContent = t;
  const diff = !!(en && en.status === 'paid' && paid && price > had);
  $('#umDiffBox').classList.toggle('hidden', !diff);
  $('#umDiffTxt').textContent = diff ? `Үлдэгдэл ${DW.money(price - had)}-ийг авсан` : '';
}
const umOpts = (sel, list, cur) => { $(sel).innerHTML = [...new Set([cur, ...list].filter(Boolean))].map(v => `<option value="${DW.esc(v)}">${DW.esc(v)}</option>`).join(''); $(sel).value = cur || list[0] || ''; };
function umTimes(cur) {
  const c = DW.courses[$('#umCourse').value];
  umOpts('#umTime', c && c.times && c.times.length ? c.times : DW.shifts().map(x => `${x.name} ${x.time}`), cur);
}
$('#umCourse').addEventListener('change', () => { umTimes($('#umTime').value); umDraw(); });
$('#umMonths').addEventListener('change', umDraw);
document.querySelectorAll('[name=umPay]').forEach(r => r.addEventListener('change', umDraw));
function openM(u) {
  EU = u; const en = u.en[0];
  $('#umSub').textContent = u.email || '';
  $('#umName').value = u.name || ''; $('#umPhone').value = u.phone || '';
  $('#umCourse').value = en ? en.course : '';
  document.querySelectorAll('[name=umPay]').forEach(r => r.checked = r.value === (en && en.status === 'paid' ? 'paid' : 'unpaid'));
  $('#umMonths').innerHTML = (en && en.months ? '' : '<option value="">Хугацаагүй (сургалтын үнэ)</option>') + DW.durs().map(d => `<option value="${d.m}">${d.m} сар · ${DW.money(d.price)}</option>`).join('');
  $('#umMonths').value = en && en.months ? String(en.months) : '';
  umTimes(en && en.time);
  umOpts('#umLevel', ['Огт мэдэхгүй', 'Үсэг мэднэ', 'Дунд', '—'], en && en.level);
  $('#umDiff').checked = false; umDraw();
  ['#f-umName', '#f-umPhone'].forEach(x => $(x).classList.remove('err')); $('#umErr').classList.add('hidden');
  $('#uModal').classList.remove('hidden'); $('#umName').focus();
}
$('#umCancel').onclick = closeM;
$('#uModal').addEventListener('click', e => { if (e.target.id === 'uModal') closeM(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && EU) closeM(); });
$('#uForm').onsubmit = async e => {
  e.preventDefault(); if (!EU) return;
  const name = $('#umName').value.trim(), phone = $('#umPhone').value.trim(), course = $('#umCourse').value;
  const paid = document.querySelector('[name=umPay]:checked').value === 'paid';
  const bn = !name || name.length > 80, bp = !/^\d{8}$/.test(phone);
  $('#f-umName').classList.toggle('err', bn); $('#f-umPhone').classList.toggle('err', bp);
  if (bn || bp) return;
  const btn = $('#umSave'); btn.disabled = true; $('#umErr').classList.add('hidden');
  try {
    const u = EU, en = u.en[0];
    if (name !== (u.name || '') || phone !== (u.phone || '')) await DW.adminSaveUser(u.uid, { name, phone });
    if (course) {
      const { months, price, paidAmt } = umCalc(), time = $('#umTime').value, level = $('#umLevel').value;
      if (!en) await DW.adminEnroll({ ...u, name, phone }, course, paid, { time, level, ...(months ? { months } : {}) });
      else {
        const p = {};
        if (en.course !== course) Object.assign(p, { course, courseName: DW.courses[course].name });
        if (months && months !== en.months) p.months = months;
        if (price !== +en.price) Object.assign(p, { price, paidAmt });
        if (time !== en.time) p.time = time;
        if (level !== en.level) p.level = level;
        if (Object.keys(p).length) await DW.adminUpdateEnroll(en.id, p);
        if ((en.status === 'paid') !== paid || (paid && $('#umDiff').checked)) await DW.setPaid(en.id, paid);
      }
    } else if (en) {
      // «Сургалтгүй»: дансны бүх бүртгэлийг устгана (төлөгдсөн бол баталгаажуулна, суудал буцаж нэмэгдэнэ)
      if (u.en.some(x => x.status === 'paid') && !confirm(`${u.name || u.email}-ийн ТӨЛӨГДСӨН бүртгэлийг устгах уу? Сургалтын эрх хаагдана, буцаах боломжгүй.`)) { btn.disabled = false; return; }
      for (const x of u.en) await DW.adminDeleteEnroll(x.id);
    }
    closeM(); await load();
  } catch (err) { $('#umErr').textContent = DW.friendly(err); $('#umErr').classList.remove('hidden'); }
  btn.disabled = false;
};
$('#users').onclick = async e => {
  const ed = e.target.closest('[data-uedit]'), py = e.target.closest('[data-upay]');
  if (ed) { const u = uRows().find(x => x.uid === ed.dataset.uedit); if (u) openM(u); return; }
  if (py) {
    const u = uRows().find(x => x.uid === py.dataset.upay); if (!u || !u.en[0]) return;
    if (!confirm(`${u.name || u.email}: «${u.en[0].courseName}» төлбөрийг төлөгдсөн болгох уу?`)) return;
    py.disabled = true;
    try { await DW.setPaid(u.en[0].id, true); await load(); } catch (err) { alert(DW.friendly(err)); py.disabled = false; }
    return;
  }
  const dl = e.target.closest('[data-udel]');
  if (dl) {
    const u = uRows().find(x => x.uid === dl.dataset.udel); if (!u || u.adm) return;
    if (!confirm(`${u.name || u.email} сурагчийг хасах уу?\n\nБүртгэл, төлбөр, сургалтын эрх, community гишүүнчлэл, цээжлэлтийн явц устана. Буцаах боломжгүй.${u.en.some(e => e.startAt) ? '\nСуудал буцаж нэмэгдэнэ.' : ''}`)) return;
    dl.disabled = true;
    try { await DW.adminRemoveUser(u.uid); await load(); } catch (err) { alert(DW.friendly(err)); dl.disabled = false; }
    return;
  }
  const b = e.target.closest('[data-teach]'); if (!b) return;
  const u = US.find(x => x.uid === b.dataset.teach); if (!u) return;
  const on = !TE.has(u.uid);
  if (!confirm(on ? `${u.name || u.email}-д багшийн эрх өгөх үү?` : `${u.name || u.email}-ийн багшийн эрхийг хасах уу?`)) return;
  b.disabled = true;
  try { await DW.setTeacher(u.uid, on, { name: u.name || '', email: u.email || '' }); on ? TE.add(u.uid) : TE.delete(u.uid); drawUsers(); }
  catch (err) { alert(DW.friendly(err)); b.disabled = false; }
};
$('#ucsv').onclick = () => {
  const head = ['Нэр', 'Имэйл', 'Утас', 'Бүртгүүлсэн', 'Сургалт', 'Төлбөр'];
  const rows = uFiltered().map(u => [u.name, u.email, u.phone, DW.date(u.createdAt), [...new Set(u.en.map(e => e.courseName))].join(', '), UST[u.st][0]]);
  const csv = '﻿' + [head, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'dreamway-dansnuud.csv'; a.click();
};

function filtered() {
  const q = $('#q').value.trim().toLowerCase(), st = $('#fStatus').value, c = $('#fCourse').value;
  return EN.filter(e => (!st || (st === 'cash' ? !!e.cashAmt : e.status === st)) && (!c || e.course === c) &&
    (!q || [e.id, e.name, e.phone, e.email].some(v => String(v || '').toLowerCase().includes(q))));
}
function draw() {
  const l = filtered();
  $('#rows').innerHTML = l.map(e => `<tr>
    <td class="code-s">${DW.esc(e.id)}</td>
    <td><b>${DW.esc(e.name)}</b><br><small class="muted">${DW.esc(e.phone)} · ${DW.esc(e.email)}</small></td>
    <td>${DW.esc(e.courseName)}<br><small class="muted">${DW.esc(e.time)} · ${DW.esc(e.level)}</small>${e.note ? `<br><small class="muted" title="${DW.esc(e.note)}">“${DW.esc(e.note.slice(0, 40))}${e.note.length > 40 ? '…' : ''}”</small>` : ''}</td>
    <td><b>${DW.money(e.price)}</b>${e.months ? `<br><small class="muted">${e.months} сар</small>` : ''}${e.status === 'paid' && DW.accessUntil(e) ? `<br><small class="${DW.daysLeft(e) <= 0 ? '' : 'muted'}" style="${DW.daysLeft(e) <= 0 ? 'color:var(--accent);font-weight:800' : ''}">Эрх ${DW.date(DW.accessUntil(e))} · ${DW.daysLeft(e) <= 0 ? 'ДУУССАН' : DW.daysLeft(e) + ' өдөр'}</small>` : ''}</td>
    <td>${DW.date(e.createdAt)}</td>
    <td>${e.cashAmt ? `<span class="badge badge--accent" style="margin-bottom:4px">💵 Бэлэн хүсэлт · ${DW.money(e.cashAmt)}</span><br>` : ''}${e.status !== 'paid' ? '<span class="badge badge--accent">Төлөгдөөгүй</span>' : DW.balance(e) > 0 ? `<span class="badge badge--success">Хэсэгчлэн${e.paidBy === 'qpay' ? ' · QPay' : ''}</span><br><small class="muted">${DW.money(DW.paidAmt(e))} / үлд. ${DW.money(DW.balance(e))}</small>` : `<span class="badge badge--success">Төлөгдсөн${e.paidBy === 'qpay' ? ' · QPay' : ''}</span>`}</td>
    <td>${e.cashAmt ? `<button class="sbtn sbtn--ok" data-cashok="${DW.esc(e.id)}">💵 Баталгаажуулах</button> <button class="sbtn" data-cashno="${DW.esc(e.id)}">Цуцлах</button> ` : ''}${e.status === 'paid' ? `${DW.accessUntil(e) ? `<button class="sbtn" data-ext="${DW.esc(e.id)}">± Хоног</button> ` : ''}${DW.balance(e) > 0 ? `<button class="sbtn sbtn--ok" data-addpay="${DW.esc(e.id)}">+ Төлөлт</button> ` : ''}<button class="sbtn" data-unpay="${DW.esc(e.id)}">Буцаах</button>` : `<button class="sbtn sbtn--ok" data-pay="${DW.esc(e.id)}">Төлөгдсөн болгох</button>`}</td>
  </tr>`).join('') || '<tr><td colspan="7" class="muted">Бүртгэл олдсонгүй</td></tr>';
  document.querySelectorAll('[data-cashok],[data-cashno]').forEach(b => b.onclick = async () => {
    const ok = !!b.dataset.cashok, e = EN.find(x => x.id === (b.dataset.cashok || b.dataset.cashno));
    if (!confirm(ok ? `${e.id} · ${e.name}\n${DW.money(e.cashAmt)} бэлнээр авсан уу? Баталгаажуулбал сурагчийн эрх нээгдэж, имэйл явна.` : `${e.id} · ${e.name}\nБэлэн төлбөрийн хүсэлтийг цуцлах уу?`)) return;
    b.disabled = true; try { await DW.cashDecide(e.id, ok); await load(); } catch (err) { alert(DW.friendly(err)); b.disabled = false; }
  });
  document.querySelectorAll('[data-ext]').forEach(b => b.onclick = async () => {
    const e = EN.find(x => x.id === b.dataset.ext);
    const v = prompt(`${e.id} · ${e.name}\nЭрхийг хэдэн хоногоор сунгах вэ? (хасахад сөрөг тоо, жишээ: 7 эсвэл -3)`, '7');
    if (v == null) return; const n = Math.round(+v);
    if (!n || Math.abs(n) > 365) return alert('1–365 хоног оруулна уу (хасахад сөрөг).');
    b.disabled = true; try { await DW.extendDays(e.id, n); await load(); } catch (err) { alert(DW.friendly(err)); b.disabled = false; }
  });
  document.querySelectorAll('[data-addpay]').forEach(b => b.onclick = async () => {
    const e = EN.find(x => x.id === b.dataset.addpay), bal = DW.balance(e);
    const v = prompt(`${e.id} · ${e.name}\nҮлдэгдэл ${DW.money(bal)}. Хэдийг орсон гэж бүртгэх вэ? (₮)`, bal);
    if (v == null) return; const amt = Math.round(+String(v).replace(/[^\d]/g, ''));
    if (!(amt >= 1000 && amt <= bal)) return alert('Дүн 1,000₮-өөс үлдэгдэл (' + DW.money(bal) + ') хүртэл байна.');
    b.disabled = true; try { await DW.addPayment(e.id, amt); await load(); } catch (err) { alert(DW.friendly(err)); b.disabled = false; }
  });
  document.querySelectorAll('[data-pay],[data-unpay]').forEach(b => b.onclick = async () => {
    const id = b.dataset.pay || b.dataset.unpay, paid = !!b.dataset.pay;
    if (!paid && !confirm(`${id} бүртгэлийг «Төлөгдөөгүй» болгох уу?`)) return;
    b.disabled = true;
    try { await DW.setPaid(id, paid); await load(); } catch (e) { alert(DW.friendly(e)); b.disabled = false; }
  });
}
['#q', '#fStatus', '#fCourse'].forEach(s => $(s).addEventListener('input', draw));

$('#csv').onclick = () => {
  const head = ['Код', 'Нэр', 'Утас', 'Имэйл', 'Сургалт', 'Цаг', 'Түвшин', 'Дүн', 'Огноо', 'Төлөв', 'Төлсөн дүн', 'Хугацаа (сар)', 'Тэмдэглэл'];
  const rows = filtered().map(e => [e.id, e.name, e.phone, e.email, e.courseName, e.time, e.level, e.price, DW.date(e.createdAt), e.status !== 'paid' ? 'Төлөгдөөгүй' : DW.balance(e) > 0 ? 'Хэсэгчлэн' : 'Төлөгдсөн', DW.paidAmt(e), e.months || '', e.note || '']);
  const csv = '﻿' + [head, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'dreamway-burtgel.csv'; a.click();
};

// ---- Видео хичээл ----
Object.entries(DW.courses).forEach(([k, c]) => $('#lcourse').insertAdjacentHTML('beforeend', `<option value="${k}">${DW.esc(c.name)}</option>`));
let LS = [];
const lPrev = () => { const id = DW.ytId($('#lurl').value); $('#lprev').classList.toggle('hidden', !id); if (id) $('#lprev img').src = `https://i.ytimg.com/vi/${id}/mqdefault.jpg`; return id; };
$('#lurl').addEventListener('input', () => { $('#f-lurl').classList.remove('err'); lPrev(); });
const lReset = () => { $('#lform').reset(); $('#lid').value = ''; $('#lpub').checked = true; $('#lsave').textContent = 'Хичээл нэмэх'; $('#lcancel').classList.add('hidden'); ['#f-lurl', '#f-ltitle', '#f-lpdf'].forEach(x => $(x).classList.remove('err')); lPrev(); };
const cName = c => c === 'all' ? 'Бүх сургалт' : (DW.courses[c] ? DW.courses[c].name : c);
async function loadLs() {
  LS = DW.sortLessons(await DW.listLessons(true));
  $('#lchaps').innerHTML = [...new Set(LS.map(l => l.chapter).filter(Boolean))].map(c => `<option value="${DW.esc(c)}">`).join('');
  $('#llist').innerHTML = LS.map(l => `<div class="pli lpli"><img src="https://i.ytimg.com/vi/${DW.esc(l.videoId)}/default.jpg" alt="">
    <b title="${DW.esc(l.title)}">${DW.esc(l.title)} <small class="muted">· ${DW.esc(l.chapter || '—')} · ${DW.esc(cName(l.course))}</small></b>
    ${l.published ? '' : '<small class="muted">Ноорог</small>'}<button class="sbtn" data-ledit="${DW.esc(l.id)}">Засах</button><button class="sbtn" data-ldel="${DW.esc(l.id)}">Устгах</button></div>`).join('')
    || '<p class="muted">Хичээл алга. Дээрх формоор эхний хичээлээ нэмнэ үү.</p>';
}
$('#llist').onclick = async e => {
  const ed = e.target.closest('[data-ledit]'), del = e.target.closest('[data-ldel]');
  if (ed) {
    const l = LS.find(x => x.id === ed.dataset.ledit); if (!l) return;
    $('#lid').value = l.id; $('#lurl').value = 'https://youtu.be/' + l.videoId; $('#ltitle').value = l.title || ''; $('#lcourse').value = l.course || 'all';
    $('#lchap').value = l.chapter || ''; $('#lorder').value = l.order ?? ''; $('#lbody').value = l.body || ''; $('#lpdf').value = l.pdfUrl || ''; $('#lpub').checked = !!l.published;
    lPrev(); $('#lsave').textContent = 'Хадгалах'; $('#lcancel').classList.remove('hidden'); $('#lform').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (del) {
    const l = LS.find(x => x.id === del.dataset.ldel);
    if (!l || !confirm(`«${l.title}» хичээлийг устгах уу?`)) return;
    del.disabled = true;
    try { await DW.deleteLesson(l.id); await loadLs(); } catch (err) { alert(DW.friendly(err)); del.disabled = false; }
  }
};
$('#lcancel').onclick = lReset;
$('#lform').onsubmit = async e => {
  e.preventDefault();
  const videoId = lPrev(), title = $('#ltitle').value.trim(), pdfUrl = $('#lpdf').value.trim();
  const bad = { '#f-lurl': !videoId, '#f-ltitle': !title, '#f-lpdf': !!pdfUrl && !/^https:\/\//.test(pdfUrl) };
  Object.entries(bad).forEach(([k, v]) => $(k).classList.toggle('err', v));
  if (Object.values(bad).some(Boolean)) return;
  const btn = $('#lsave'); btn.disabled = true;
  try {
    const o = $('#lorder').value;
    const data = { course: $('#lcourse').value, chapter: $('#lchap').value.trim(), order: o === '' ? LS.length + 1 : +o, title, videoId, body: $('#lbody').value.trim(), pdfUrl, published: $('#lpub').checked, author: user.email };
    if ($('#lid').value) data.id = $('#lid').value;
    await DW.saveLesson(data);
    $('#lmsg').innerHTML = '<div class="alert alert--ok">Хадгаллаа ✓</div>'; setTimeout(() => $('#lmsg').innerHTML = '', 2500);
    const keep = { c: data.course, ch: data.chapter }; lReset(); $('#lcourse').value = keep.c; $('#lchap').value = keep.ch; await loadLs();
  } catch (err) { $('#lmsg').innerHTML = `<div class="alert">${DW.esc(DW.friendly(err))}</div>`; }
  btn.disabled = false;
};
loadLs().catch(e => { $('#llist').innerHTML = `<div class="alert">${DW.esc(DW.friendly(e))}</div>`; });

// ---- Материал ----
Object.entries(DW.CATS).forEach(([k, v]) => $('#pcat').insertAdjacentHTML('beforeend', `<option value="${k}">${v}</option>`));
let PS = [];
const resetForm = () => { $('#pform').reset(); $('#pid').value = ''; $('#ppub').checked = true; $('#psave').textContent = 'Нийтлэх'; $('#pcancel').classList.add('hidden'); };
async function loadPosts() {
  PS = await DW.listPosts(true);
  $('#plist').innerHTML = PS.map(p => `<div class="pli"><span class="badge ${p.published ? 'badge--success' : ''}">${p.published ? 'Нийтэлсэн' : 'Ноорог'}</span>
    <b title="${DW.esc(p.title)}">${DW.esc(p.title)}</b><small class="muted">${DW.esc(DW.CATS[p.category] || '')} · ${DW.date(p.createdAt)}</small>
    <button class="sbtn" data-edit="${DW.esc(p.id)}">Засах</button><button class="sbtn" data-del="${DW.esc(p.id)}">Устгах</button></div>`).join('')
    || '<p class="muted">Материал алга. Дээрх формоор нэмнэ үү.</p>';
  $('#seed').classList.toggle('hidden', PS.length > 0 || !(window.DW_SEED || []).length);
}
$('#plist').onclick = async e => {
  const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
  if (ed) {
    const p = PS.find(x => x.id === ed.dataset.edit); if (!p) return;
    $('#pid').value = p.id; $('#ptitle').value = p.title || ''; $('#pcat').value = p.category || 'lesson'; $('#psum').value = p.summary || '';
    $('#pbody').value = p.body || ''; $('#ppdf').value = p.pdfUrl || ''; $('#ppub').checked = !!p.published;
    $('#psave').textContent = 'Хадгалах'; $('#pcancel').classList.remove('hidden'); $('#pform').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (del) {
    const p = PS.find(x => x.id === del.dataset.del);
    if (!p || !confirm(`«${p.title}» материалыг устгах уу?`)) return;
    del.disabled = true;
    try { await DW.deletePost(p.id); await loadPosts(); } catch (err) { alert(DW.friendly(err)); del.disabled = false; }
  }
};
$('#pcancel').onclick = resetForm;
$('#pform').onsubmit = async e => {
  e.preventDefault();
  const title = $('#ptitle').value.trim(), pdf = $('#ppdf').value.trim();
  $('#f-title').classList.toggle('err', !title);
  const pdfBad = pdf && !/^(https:\/\/|\.\.\/)/.test(pdf);
  $('#f-pdf').classList.toggle('err', !!pdfBad);
  if (!title || pdfBad) return;
  const btn = $('#psave'); btn.disabled = true;
  try {
    const data = { title, category: $('#pcat').value, summary: $('#psum').value.trim(), body: $('#pbody').value, pdfUrl: pdf, published: $('#ppub').checked, author: user.email };
    if ($('#pid').value) data.id = $('#pid').value;
    await DW.savePost(data);
    $('#pmsg').innerHTML = '<div class="alert alert--ok">Хадгаллаа ✓</div>'; setTimeout(() => $('#pmsg').innerHTML = '', 2500);
    resetForm(); await loadPosts();
  } catch (err) { $('#pmsg').innerHTML = `<div class="alert">${DW.esc(DW.friendly(err))}</div>`; }
  btn.disabled = false;
};
$('#seed').onclick = async () => {
  const b = $('#seed'); b.disabled = true;
  try { for (const p of [...window.DW_SEED].reverse()) await DW.savePost({ ...p, published: true, author: user.email }); await loadPosts(); }
  catch (err) { alert(DW.friendly(err)); b.disabled = false; }
};
loadPosts().catch(e => { $('#plist').innerHTML = `<div class="alert">${DW.esc(DW.friendly(e))}</div>`; });

// ---- Тестийн асуулт ----
let QS = [], qf = '';
const HG = /[가-힣]/;
const qSecUI = () => {
  const L = $('#qsec').value === 'listening';
  $('#qboxL').textContent = L ? 'Сонсох солонгос текст (хөтөч уншина)' : 'Солонгос текст (дэлгэц дээр харагдана, заавал биш)';
  $('#qboxH').innerHTML = L ? 'Нэг хүн ярих бол: <b class="kr">작업 중에는 안전모를 쓰세요.</b> · Яриа бол: <b class="kr">가: 어디에 가요? 나: 마트에 가요.</b>' : 'Жишээ: <b class="kr">사과</b> · <b class="kr">금연</b> · <b class="kr">저는 몽골 ( ) 입니다.</b>';
  $('#f-qaudio').classList.toggle('hidden', !L); $('#qplay').classList.toggle('hidden', !L);
};
$('#qsec').onchange = qSecUI; qSecUI();
$('#qplay').onclick = () => {
  const url = $('#qaudio').value.trim(), t = $('#qbox').value.trim();
  if (url) { new Audio(url).play().catch(() => alert('Аудио тоглуулж чадсангүй.')); return; }
  if (!t || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/[가나]\s*:/g, ' ')); u.lang = 'ko-KR'; u.rate = .85;
  const v = speechSynthesis.getVoices().find(x => /^ko/i.test(x.lang)); if (v) u.voice = v; speechSynthesis.speak(u);
};
const qReset = () => { $('#qform').reset(); $('#qid').value = ''; $('#qpub').checked = true; $('#qsave').textContent = 'Асуулт нэмэх'; $('#qcancel').classList.add('hidden'); ['#f-qprompt', '#f-qbox', '#f-qopts', '#f-qaudio'].forEach(x => $(x).classList.remove('err')); qSecUI(); };
function qDraw() {
  const l = QS.filter(q => !qf || q.section === qf);
  $('#qlist').innerHTML = l.map((q, n) => `<div class="pli"><span class="badge ${q.section === 'listening' ? 'badge--accent' : ''}">${q.section === 'listening' ? '🎧 Сонсгол' : 'Уншлага'}</span>
    <b title="${DW.esc(q.prompt)}"><span class="${HG.test(q.box) ? 'kr' : ''}">${DW.esc(q.box || q.prompt)}</span> <small class="muted">→ ${DW.esc((q.options || [])[q.answer] || '')}</small></b>
    ${q.published ? '' : '<small class="muted">Ноорог</small>'}<button class="sbtn" data-qedit="${DW.esc(q.id)}">Засах</button><button class="sbtn" data-qdel="${DW.esc(q.id)}">Устгах</button></div>`).join('')
    || '<p class="muted">Асуулт алга. Дээрх формоор нэмнэ үү.</p>';
  $('#qfilter').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.f === qf));
}
async function loadQs() {
  QS = await DW.listQuestions(true);
  const pub = QS.filter(q => q.published), r = pub.filter(q => q.section === 'reading').length, l = pub.filter(q => q.section === 'listening').length;
  const okEps = r >= 20 && l >= 20;
  $('#qStat').innerHTML = `Нийтэлсэн: <b>Уншлага ${r}</b> · <b>Сонсгол ${l}</b> · ${okEps ? '<span style="color:var(--success);font-weight:800">EPS жишиг шалгалт бүтэн (20+20) ✓</span>' : `<span style="color:var(--accent);font-weight:800">EPS жишиг шалгалтад тус бүр 20 хэрэгтэй</span>`}. Асуулт олон байх тусам тест удаа бүр өөр гарна.`;
  $('#qseed').classList.toggle('hidden', QS.length > 0 || !(window.DW_QSEED || []).length);
  qDraw();
}
$('#qfilter').onclick = e => { const b = e.target.closest('button'); if (b) { qf = b.dataset.f; qDraw(); } };
$('#qlist').onclick = async e => {
  const ed = e.target.closest('[data-qedit]'), del = e.target.closest('[data-qdel]');
  if (ed) {
    const q = QS.find(x => x.id === ed.dataset.qedit); if (!q) return;
    $('#qid').value = q.id; $('#qsec').value = q.section; $('#qtopic').value = q.topic || ''; $('#qprompt').value = q.prompt || ''; $('#qbox').value = q.box || '';
    $('#qaudio').value = q.audioUrl || ''; $('#qexp').value = q.explain || ''; $('#qpub').checked = !!q.published;
    document.querySelectorAll('.qo').forEach((x, i) => { x.value = (q.options || [])[i] || ''; });
    document.querySelectorAll('[name=qans]').forEach(x => { x.checked = +x.value === +q.answer; });
    qSecUI(); $('#qsave').textContent = 'Хадгалах'; $('#qcancel').classList.remove('hidden'); $('#qform').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (del) {
    const q = QS.find(x => x.id === del.dataset.qdel);
    if (!q || !confirm('Энэ асуултыг устгах уу?')) return;
    del.disabled = true;
    try { await DW.deleteQuestion(q.id); await loadQs(); } catch (err) { alert(DW.friendly(err)); del.disabled = false; }
  }
};
$('#qcancel').onclick = qReset;
$('#qform').onsubmit = async e => {
  e.preventDefault();
  const section = $('#qsec').value, prompt = $('#qprompt').value.trim(), box = $('#qbox').value.trim(), audioUrl = $('#qaudio').value.trim();
  const options = [...document.querySelectorAll('.qo')].map(x => x.value.trim());
  const answer = +document.querySelector('[name=qans]:checked').value;
  const bad = { '#f-qprompt': !prompt, '#f-qbox': section === 'listening' && !box && !audioUrl, '#f-qopts': options.some(o => !o), '#f-qaudio': !!audioUrl && !/^https:\/\//.test(audioUrl) };
  Object.entries(bad).forEach(([k, v]) => $(k).classList.toggle('err', v));
  if (Object.values(bad).some(Boolean)) return;
  const btn = $('#qsave'); btn.disabled = true;
  try {
    const data = { section, topic: $('#qtopic').value.trim(), prompt, box, audioUrl: section === 'listening' ? audioUrl : '', options, answer, explain: $('#qexp').value.trim(), published: $('#qpub').checked, author: user.email };
    if ($('#qid').value) data.id = $('#qid').value;
    await DW.saveQuestion(data);
    $('#qmsg').innerHTML = '<div class="alert alert--ok">Хадгаллаа ✓</div>'; setTimeout(() => $('#qmsg').innerHTML = '', 2500);
    const keep = section; qReset(); $('#qsec').value = keep; qSecUI(); await loadQs();
  } catch (err) { $('#qmsg').innerHTML = `<div class="alert">${DW.esc(DW.friendly(err))}</div>`; }
  btn.disabled = false;
};

// ---- Асуултыг олноор оруулах ----
const OPT = /^\s*([1-4]|[①②③④]|[A-Da-d])\s*[.)\]]\s*(.+)$/, ANS = /^\s*(?:Хариу|Зөв|Answer|Ans|A|정답)\s*[:：=]\s*(.+)$/i, EXP = /^\s*(?:Тайлбар|Explain|E|해설)\s*[:：]\s*(.+)$/i, BOX = /^\s*(?:Текст|Box|Солонгос)\s*[:：]\s*(.*)$/i, AUD = /^\s*(?:Аудио|Audio)\s*[:：]\s*(\S+)\s*$/i;
const optIdx = t => { t = String(t).trim(); const m = t.match(/^([1-4])\b/) || t.match(/^([A-Da-d])\b/) || t.match(/^([①②③④])/); if (!m) return -1; const c = m[1]; return /\d/.test(c) ? +c - 1 : /[A-Da-d]/.test(c) ? c.toUpperCase().charCodeAt(0) - 65 : '①②③④'.indexOf(c); };
function parseQs(text, section) {
  return text.replace(/\r/g, '').split(/\n\s*(?:-{3,}\s*)?\n|\n-{3,}\n/).map(b => b.trim()).filter(Boolean).map((blk, i) => {
    const q = { section, prompt: '', box: '', audioUrl: '', options: [], answer: -1, explain: '' }, pr = [], err = [];
    blk.split('\n').forEach(l => {
      let m;
      if ((m = l.match(AUD))) q.audioUrl = m[1];
      else if ((m = l.match(BOX))) q.box = m[1].trim();
      else if ((m = l.match(EXP))) q.explain = m[1].trim();
      else if ((m = l.match(OPT)) && q.options.length < 4) q.options.push(m[2].trim());
      else if ((m = l.match(ANS)) && q.options.length) q.answer = optIdx(m[1]) >= 0 ? optIdx(m[1]) : q.options.findIndex(o => o === m[1].trim());
      else if (!q.options.length) pr.push(l.trim());
    });
    q.prompt = pr.join(' ').trim();
    if (!q.prompt) err.push('асуулт байхгүй'); else if (q.prompt.length > 200) err.push('асуулт 200 тэмдэгтээс урт');
    if (q.options.length !== 4) err.push(`сонголт ${q.options.length}/4`);
    if (q.answer < 0 || q.answer > 3) err.push('«Хариу:» буруу/алга');
    if (q.box.length > 600) err.push('текст 600-аас урт');
    if (section === 'listening' && !q.box && !q.audioUrl) err.push('сонсголд текст эсвэл аудио хэрэгтэй');
    if (q.audioUrl && !/^https:\/\//.test(q.audioUrl)) err.push('аудио холбоос https биш');
    return { n: i + 1, q, err };
  });
}
let BQ = [];
$('#bcheck').onclick = () => {
  BQ = parseQs($('#btext').value, $('#bsec').value);
  const ok = BQ.filter(x => !x.err.length);
  $('#bprev').innerHTML = BQ.length ? `<p style="margin:0 0 8px;font-weight:800">${ok.length} зөв · ${BQ.length - ok.length} алдаатай · нийт ${BQ.length}</p><div class="plist">${BQ.map(x => `<div class="pli"><b>${x.err.length ? '❌' : '✅'} ${x.n}. ${DW.esc(x.q.prompt || '—')}</b><span class="muted">${x.err.length ? DW.esc(x.err.join(', ')) : DW.esc(x.q.options.map((o, i) => (i === x.q.answer ? '✓ ' : '') + o).join(' · '))}</span></div>`).join('')}</div>` : '<p class="muted">Асуулт олдсонгүй.</p>';
  $('#bgo').classList.toggle('hidden', !ok.length); $('#bgo').textContent = `${ok.length} асуулт оруулах`;
};
$('#bgo').onclick = async () => {
  const ok = BQ.filter(x => !x.err.length).slice(0, 200); if (!ok.length) return;
  const b = $('#bgo'); b.disabled = true; let n = 0;
  try {
    for (const x of ok) { await DW.saveQuestion({ ...x.q, audioUrl: $('#bsec').value === 'listening' ? x.q.audioUrl : '', topic: $('#btopic').value.trim(), published: $('#bpub').checked, author: user.email }); n++; b.textContent = `${n}/${ok.length}…`; }
    $('#bprev').innerHTML = `<div class="alert alert--ok">${n} асуулт нэмэгдлээ ✓</div>`; $('#btext').value = ''; $('#bgo').classList.add('hidden'); BQ = [];
    await loadQs();
  } catch (err) { $('#bprev').innerHTML = `<div class="alert">${n} асуулт нэмэгдсэн, дараа нь алдаа: ${DW.esc(DW.friendly(err))}</div>`; }
  b.disabled = false;
};
$('#qseed').onclick = async () => {
  const b = $('#qseed'); b.disabled = true; b.textContent = 'Нэмж байна…';
  try { for (const q of window.DW_QSEED) await DW.saveQuestion({ ...q, published: true, author: user.email }); await loadQs(); }
  catch (err) { alert(DW.friendly(err)); b.disabled = false; b.textContent = 'Жишээ асуулт нэмэх (40)'; }
};
loadQs().catch(e => { $('#qlist').innerHTML = `<div class="alert">${DW.esc(DW.friendly(e))}</div>`; });

// ---- Сургалтын мэдээлэл (нүүрийн карт, үнэ, суудал) ----
const BASE = ['basic', 'intensive', 'online'];
function cform(k, c, isNew) {
  const L = (c.lines || []).slice(); while (L.length < 3) L.push('');
  const ph = ['(хугацаа)', '(цаг)', '(онцлох зүйл)'];
  return `<form class="cform" data-k="${DW.esc(k)}" ${isNew ? 'data-new="1"' : ''} novalidate>
      <h4>${isNew ? 'Шинэ сургалт' : DW.esc(c.name)}${c.hidden ? ' <i class="ubadge b-none">Нуусан</i>' : ''}</h4>
      <div class="fld"><label>Нэр (гарчиг)</label><input name="name" maxlength="80" value="${DW.esc(c.name || '')}" placeholder="Жишээ: Хэлний бэлтгэл"></div>
      <div class="row2">
        <div class="fld"><label>Түвшний шошго</label><input name="lvl" maxlength="40" value="${DW.esc(c.lvl || '')}"></div>
        <div class="fld"><label>Солонгос бичиг</label><input name="kr" maxlength="30" value="${DW.esc(c.kr || '')}"></div>
      </div>
      <div class="llines">${L.map((t, i) => `<div class="fld"><label>Мөр ${i + 1} ${ph[i] || ''}</label><input name="l${i}" maxlength="90" value="${DW.esc(t)}"></div>`).join('')}</div>
      <button class="sbtn" type="button" data-addline>+ Мөр нэмэх</button>
      <div class="fld" style="margin-top:10px"><label>Энэ сургалтын хичээлийн цагууд (мөр бүрд нэг)</label><textarea name="times" rows="3" placeholder="Өглөө 08:00–10:00&#10;Орой 18:30–21:00">${DW.esc((c.times || []).join('\n'))}</textarea><small class="muted" style="font-size:12px;margin-top:4px;display:block">Бүртгэл дээр энэ сургалтыг сонгоход зөвхөн эдгээр цаг гарна. Хоосон бол ерөнхий хуваарь гарна.</small></div>
      <div class="fld"><label>Сонгоход харагдах тайлбар</label><textarea name="info" rows="2" maxlength="300" placeholder="Жишээ: Даваа–Баасан, 2-р давхрын танхим">${DW.esc(c.info || '')}</textarea></div>
      <div class="row2">
        <div class="fld"><label>Эхлэх огноо</label><input name="start" type="date" value="${DW.esc(c.start || '')}"></div>
        <div class="fld"><label>Дуусах огноо</label><input name="end" type="date" value="${DW.esc(c.end || '')}"></div>
      </div>
      <div class="row2">
        <div class="fld"><label>Үнэ (₮)</label><input name="price" type="number" min="1000" step="1000" value="${+c.price || ''}"></div>
        <div class="fld"><label>Үлдсэн суудал</label><input name="seats" type="number" min="0" max="999" value="${c.seats ?? 10}"><small class="muted" style="font-size:12px;margin-top:4px;display:block">Төлбөр орох бүрт автоматаар 1-ээр буурна. 0 болбол «Дүүрсэн». Хүссэн үедээ өөрчилнө.</small></div>
      </div>
      <label class="chk"><input type="checkbox" name="pop" ${c.pop ? 'checked' : ''}> «Хамгийн их сонгогддог» тэмдэг</label>
      <label class="chk"><input type="checkbox" name="show" ${c.hidden ? '' : 'checked'}> Нүүр, бүртгэлд харуулах</label>
      <p class="em2 hidden"></p>
      <div class="pform__act"><button class="btn btn--accent" type="submit">${isNew ? 'Сургалт нэмэх' : 'Хадгалах'}</button>${!isNew && !BASE.includes(k) ? '<button class="btn btn--line" type="button" data-cdel>Устгах</button>' : ''}</div>
    </form>`;
}
function drawPricing() {
  const box = $('#prcfg'); if (!box) return;
  box.innerHTML = DW.durs().map(d => `<div class="fld"><label>${d.m} сар (₮)</label><input name="m${d.m}" type="number" min="1000" step="1000" value="${d.price}"></div>`).join('') + '<button class="btn btn--accent" type="submit" style="height:46px">Үнэ хадгалах</button>';
}
$('#prform') && ($('#prform').onsubmit = async e => {
  e.preventDefault(); const f = e.target, msg = $('#prmsg'), d = {};
  for (const x of DW.durs()) { d['m' + x.m] = Math.round(+f.elements['m' + x.m].value); if (!(d['m' + x.m] >= 1000)) { msg.textContent = x.m + ' сарын үнэ 1,000₮-өөс их байх ёстой'; msg.style.color = 'var(--accent)'; return; } }
  if (!confirm('Хугацааны үнийг шинэчлэх үү? Шинэ бүртгэл, QPay шинэ үнээр явна (өмнө үүссэн бүртгэлийн үнэ хэвээр).')) return;
  try { await DW.savePricing(d); DW.pricing = d; drawPricing(); msg.textContent = 'Хадгаллаа ✓'; msg.style.color = 'var(--success)'; } catch (err) { msg.textContent = DW.friendly(err); msg.style.color = 'var(--accent)'; }
});
function drawCourses() {
  drawPricing();
  $('#cgrid').innerHTML = Object.entries(DW.courses).map(([k, c]) => cform(k, c, false)).join('')
    + cform('new' + Date.now().toString(36).slice(-6), { lines: [], seats: 10 }, true);
}
$('#cgrid').addEventListener('click', async e => {
  const f = e.target.closest('form'); if (!f) return;
  if (e.target.closest('[data-addline]')) {
    const box = f.querySelector('.llines'), n = box.children.length; if (n >= 6) return;
    box.insertAdjacentHTML('beforeend', `<div class="fld"><label>Мөр ${n + 1}</label><input name="l${n}" maxlength="90"></div>`); box.lastChild.querySelector('input').focus();
  }
  if (e.target.closest('[data-cdel]')) {
    const k = f.dataset.k;
    if (!confirm(`«${DW.courses[k].name}» сургалтыг устгах уу? Өмнө бүртгүүлсэн хүмүүсийн бүртгэл хэвээр үлдэнэ. Түр нуух бол «Нүүр, бүртгэлд харуулах»-ыг арилгана уу.`)) return;
    try { await DW.deleteCourse(k); delete DW.courses[k]; drawCourses(); } catch (err) { alert(DW.friendly(err)); }
  }
});
$('#cgrid').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, isNew = !!f.dataset.new; let k = f.dataset.k;
  const v = n => (f.elements[n] ? f.elements[n].value.trim() : '');
  const msg = f.querySelector('.em2'), btn = f.querySelector('button[type=submit]');
  const price = Math.round(+v('price')), seats = Math.round(+v('seats'));
  const bad = !v('name') ? 'Нэрийг оруулна уу' : (v('start') && v('end') && v('end') < v('start')) ? 'Дуусах огноо эхлэхээс өмнө байна' : !(price >= 1000) ? 'Үнэ 1,000₮-өөс их байх ёстой' : !(seats >= 0 && seats <= 999) ? 'Суудал 0–999' : '';
  if (bad) { msg.textContent = bad; msg.style.color = ''; msg.classList.remove('hidden'); return; }
  const old = isNew ? price : DW.courses[k].price;
  if (price !== old && !confirm(`«${v('name')}» сургалтын үнийг ${DW.money(old)} → ${DW.money(price)} болгох уу?\nШинэ бүртгэл, QPay нэхэмжлэх шинэ үнээр үүснэ.`)) return;
  btn.disabled = true;
  try {
    const lines = [...f.querySelectorAll('.llines input')].map(i => i.value.trim()).filter(Boolean);
    const times = v('times').split('\n').map(t => t.trim().slice(0, 60)).filter(Boolean).slice(0, 6);
    const data = { name: v('name'), lvl: v('lvl'), kr: v('kr'), lines, times, info: v('info').slice(0, 300), start: v('start'), end: v('end'), price, seats, pop: f.elements.pop.checked, hidden: !f.elements.show.checked };
    if (isNew) k = 'c' + Date.now().toString(36).slice(-8);
    await DW.saveCourse(k, data); DW.courses[k] = Object.assign(DW.courses[k] || {}, data);
    if (isNew) { drawCourses(); const nf = $(`#cgrid [data-k="${k}"] .em2`); nf.textContent = 'Нэмлээ ✓ Нүүр хуудсанд харагдана.'; nf.style.color = 'var(--success)'; nf.classList.remove('hidden'); return; }
    msg.textContent = 'Хадгаллаа ✓ Нүүр хуудсанд шууд шинэчлэгдэнэ.'; msg.style.color = 'var(--success)'; msg.classList.remove('hidden');
    f.querySelector('h4').innerHTML = DW.esc(data.name) + (data.hidden ? ' <i class="ubadge b-none">Нуусан</i>' : '');
  } catch (err) { msg.textContent = DW.friendly(err); msg.style.color = ''; msg.classList.remove('hidden'); }
  btn.disabled = false;
});
drawCourses();

// ---- Анги ба хуваарь ----
let CL = [];
const kEls = { id: $('#kid'), name: $('#kname'), course: $('#kcourse'), teacher: $('#kteacher'), time: $('#ktime'), room: $('#kroom'), start: $('#kstart'), end: $('#kend'), done: $('#kdone') };
let kSel = new Set();
Object.entries(DW.courses).forEach(([k, c]) => kEls.course.insertAdjacentHTML('beforeend', `<option value="${k}">${DW.esc(c.name)}</option>`));
$('#kdays').innerHTML = DW.DAYS.map((d, i) => `<label class="dchip"><input type="checkbox" value="${i + 1}"><span>${d.slice(0, 3)}</span></label>`).join('');
function drawPick() {
  const q = $('#ksearch').value.trim().toLowerCase(), course = kEls.course.value;
  const paidC = new Set(EN.filter(e => e.status === 'paid' && e.course === course).map(e => e.uid));
  const regC = new Set(EN.filter(e => e.course === course).map(e => e.uid));
  const list = US.filter(u => !q || [u.name, u.email, u.phone].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (kSel.has(b.uid) - kSel.has(a.uid)) || (paidC.has(b.uid) - paidC.has(a.uid)) || (regC.has(b.uid) - regC.has(a.uid)));
  $('#kpick').innerHTML = list.map(u => `<label class="srow2"><input type="checkbox" value="${DW.esc(u.uid)}" ${kSel.has(u.uid) ? 'checked' : ''}><span><b>${DW.esc(u.name || u.email)}</b><small>${DW.esc(u.email || '')}${u.phone ? ' · ' + DW.esc(u.phone) : ''}</small></span>${paidC.has(u.uid) ? '<i class="ubadge b-paid">Төлсөн</i>' : regC.has(u.uid) ? '<i class="ubadge b-wait">Бүртгүүлсэн</i>' : ''}</label>`).join('') || '<p class="muted" style="margin:10px">Данс олдсонгүй</p>';
  $('#kcnt').textContent = kSel.size;
}
$('#kpick').addEventListener('change', e => { const c = e.target; if (c.type !== 'checkbox') return; c.checked ? kSel.add(c.value) : kSel.delete(c.value); $('#kcnt').textContent = kSel.size; });
$('#ksearch').addEventListener('input', drawPick); kEls.course.addEventListener('change', drawPick);
async function drawClasses() {
  [CL, TL] = await Promise.all([DW.listClasses(), DW.listTeachers().catch(() => [])]);
  kEls.teacher.innerHTML = '<option value="">— Багш сонгоогүй —</option>' + TL.map(t => `<option value="${DW.esc(t.uid)}">${DW.esc(t.name || t.email)}</option>`).join('');
  if (!TL.length) kEls.teacher.insertAdjacentHTML('beforeend', '<option disabled>Багш байхгүй — данснуудаас «Багш болгох» дарна уу</option>');
  $('#klist').innerHTML = CL.length ? CL.map(c => {
    const nx = DW.nextLesson(c);
    return `<div class="pli kli"><div class="kli__b"><b>${DW.esc(c.name)}</b>${c.status === 'done' ? ' <i class="ubadge b-none">Дууссан</i>' : ''}<small>${DW.esc((DW.courses[c.course] || {}).name || c.course)} · ${(c.days || []).map(d => DW.DAYS[d - 1].slice(0, 3)).join(', ')} ${DW.esc(c.time || '')} · ${(c.students || []).length} сурагч · Багш: ${DW.esc(c.teacherName || '—')}${nx ? ' · Дараагийн хичээл ' + nx : ''}</small></div>
      <div class="kli__a"><a class="sbtn" href="../attendance/?c=${DW.esc(c.id)}">Ирц</a><button class="sbtn" data-kedit="${DW.esc(c.id)}">Засах</button><button class="sbtn sbtn--del" data-kdel="${DW.esc(c.id)}">Устгах</button></div></div>`;
  }).join('') : '<p class="muted">Анги үүсгээгүй байна.</p>';
}
let TL = [];
function kReset() {
  $('#kform').reset(); kEls.id.value = ''; kSel = new Set(); $('#ksave').textContent = 'Анги нэмэх'; $('#kcancel').classList.add('hidden'); $('#kmsg').classList.add('hidden');
  document.querySelectorAll('#kdays input').forEach(i => { i.checked = false; }); drawPick();
}
$('#kcancel').onclick = kReset;
$('#klist').addEventListener('click', async e => {
  const ed = e.target.closest('[data-kedit]'), del = e.target.closest('[data-kdel]');
  if (ed) {
    const c = CL.find(x => x.id === ed.dataset.kedit); if (!c) return;
    kEls.id.value = c.id; kEls.name.value = c.name; kEls.course.value = c.course; kEls.teacher.value = c.teacherUid || ''; kEls.time.value = c.time || ''; kEls.room.value = c.room || '';
    kEls.start.value = c.start || ''; kEls.end.value = c.end || ''; kEls.done.checked = c.status === 'done'; kSel = new Set(c.students || []);
    document.querySelectorAll('#kdays input').forEach(i => { i.checked = (c.days || []).includes(+i.value); });
    $('#ksave').textContent = 'Хадгалах'; $('#kcancel').classList.remove('hidden'); drawPick(); $('#kform').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  if (del) {
    const c = CL.find(x => x.id === del.dataset.kdel);
    if (c && confirm(`«${c.name}» ангийг устгах уу? Ангийн ирцийн бүртгэл мөн харагдахаа болино.`)) { await DW.deleteClass(c.id); if (kEls.id.value === c.id) kReset(); await drawClasses(); }
  }
});
$('#kform').addEventListener('submit', async e => {
  e.preventDefault(); const msg = $('#kmsg'); msg.classList.add('hidden');
  const days = [...document.querySelectorAll('#kdays input:checked')].map(i => +i.value);
  const bad = { name: !kEls.name.value.trim(), days: !days.length, start: !kEls.start.value };
  $('#f-kname').classList.toggle('err', bad.name); $('#f-kdays').classList.toggle('err', bad.days); $('#f-kstart').classList.toggle('err', bad.start);
  if (bad.name || bad.days || bad.start) return;
  if (kEls.end.value && kEls.end.value < kEls.start.value) { msg.textContent = 'Дуусах өдөр эхлэх өдрөөс хойш байх ёстой'; msg.style.color = ''; msg.classList.remove('hidden'); return; }
  const t = TL.find(x => x.uid === kEls.teacher.value);
  const data = { name: kEls.name.value.trim(), course: kEls.course.value, teacherUid: t ? t.uid : '', teacherName: t ? (t.name || t.email || '') : '', days, time: kEls.time.value.trim(), start: kEls.start.value, end: kEls.end.value, room: kEls.room.value.trim(), students: [...kSel], roster: Object.fromEntries([...kSel].map(id => { const u = US.find(x => x.uid === id) || {}; return [id, (u.name || u.email || 'Сурагч').slice(0, 60)]; })), status: kEls.done.checked ? 'done' : 'active' };
  const b = $('#ksave'); b.disabled = true;
  try { await DW.saveClass(kEls.id.value || null, data); msg.textContent = 'Хадгаллаа ✓'; msg.style.color = 'var(--success)'; msg.classList.remove('hidden'); kReset(); await drawClasses(); }
  catch (err) { msg.textContent = DW.friendly(err); msg.style.color = ''; msg.classList.remove('hidden'); }
  b.disabled = false;
});
drawClasses(); drawPick();

// ---- Сэтгэгдэл ----
const RST = { pending: ['Хүлээгдэж буй', 'b-wait'], approved: ['Нийтэлсэн', 'b-paid'], hidden: ['Нуусан', 'b-none'] };
async function drawReviews() {
  const L = await DW.listReviews(true);
  $('#rlist2').innerHTML = L.length ? L.sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1)).map(r => `<div class="pli kli"><div class="kli__b"><b>${DW.esc(r.name)} <span class="rstars" style="font-size:14px">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span> <i class="ubadge ${RST[r.status][1]}">${RST[r.status][0]}</i></b><small style="white-space:normal">${DW.esc(r.text)}</small></div>
    <div class="kli__a">${r.status !== 'approved' ? `<button class="sbtn" data-rst="approved" data-id="${DW.esc(r.id)}">Нийтлэх</button>` : `<button class="sbtn" data-rst="hidden" data-id="${DW.esc(r.id)}">Нуух</button>`}<button class="sbtn sbtn--del" data-rdel="${DW.esc(r.id)}">Устгах</button></div></div>`).join('') : '<p class="muted">Сэтгэгдэл ирээгүй байна.</p>';
}
$('#rlist2').addEventListener('click', async e => {
  const st = e.target.closest('[data-rst]'), del = e.target.closest('[data-rdel]');
  try {
    if (st) { await DW.setReviewStatus(st.dataset.id, st.dataset.rst); await drawReviews(); }
    if (del && confirm('Энэ сэтгэгдлийг устгах уу?')) { await DW.deleteReview(del.dataset.rdel); await drawReviews(); }
  } catch (err) { alert(DW.friendly(err)); }
});
drawReviews().catch(e => { $('#rlist2').innerHTML = `<div class="alert">${DW.esc(DW.friendly(e))}</div>`; });

// ---- Үгийн сан ----
async function drawWords() {
  const L = await DW.listWords();
  $('#wcnt').textContent = L.length; $('#wdays').textContent = Math.ceil(L.length / 10);
  $('#wlist').innerHTML = L.slice().reverse().slice(0, 80).map(w => `<div class="pli"><b><span class="kr">${DW.esc(w.kr)}</span> <small class="muted">· ${DW.esc(w.mn)}</small></b><button class="sbtn sbtn--del" data-wdel="${DW.esc(w.id)}">Устгах</button></div>`).join('') + (L.length > 80 ? `<p class="muted">Сүүлийн 80 үгийг харуулав.</p>` : '');
}
// «Үг - утга» мөрийг уян хатан задлана: " - ", "–", ":", "=", "→", ";", tab, мөн «안전모-Малгай» (зайгүй) ба «안전모 Малгай» хэлбэр
const WHG = '[\\u1100-\\u11FF\\u3130-\\u318F\\uAC00-\\uD7AF]';
function parseWordLine(raw) {
  const l = raw.replace(/^\s*(?:\d+\s*[.)]|[•*·▪●])\s*/, '').trim();
  const SEP = /\s+[-–—:=→]+>?\s+|\s*[;=→：]\s*/;
  let p;
  if (l.includes('\t')) p = l.split(/\t+/);
  else if (SEP.test(l)) p = l.split(SEP);
  else {
    const m = l.match(new RegExp('^(' + WHG + '[^\\s\\-–—:=]*)\\s*[-–—:=]\\s*(.+)$')) || l.match(new RegExp('^(' + WHG + '\\S*)\\s+(.+)$'));
    p = m ? [m[1], m[2]] : [l];
  }
  p = p.map(x => x.trim()).filter((x, i) => i < 2 || x);
  return { kr: p[0] || '', mn: p[1] || '', ex: p.slice(2).join(' - ') };
}
const wLines = () => $('#wtext').value.split('\n').map(l => l.trim()).filter(Boolean);
function wCheck() {
  const arr = [], errs = [];
  wLines().forEach((l, i) => {
    const w = parseWordLine(l);
    if (!w.kr || !w.mn) errs.push(`${i + 1}-р мөр: «Солонгос үг - Монгол утга» хэлбэртэй байх ёстой`);
    else if (w.kr.length > 60 || w.mn.length > 120 || w.ex.length > 200) errs.push(`${i + 1}-р мөр хэт урт (үг ≤60, утга ≤120, жишээ ≤200 тэмдэгт)`);
    else arr.push(w);
  });
  return { arr, errs };
}
$('#wtext').addEventListener('input', () => {
  const { arr, errs } = wCheck(); const pv = $('#wprev'); if (!pv) return;
  pv.textContent = wLines().length ? `${arr.length} үг танигдлаа` + (errs.length ? ` · ${errs.length} мөр буруу` : ' ✓') : '';
  pv.style.color = errs.length ? 'var(--danger, #C0392B)' : 'var(--success)';
});
$('#wform').addEventListener('submit', async e => {
  e.preventDefault(); const m = $('#wmsg'); const say = (t, ok) => { m.textContent = t; m.style.color = ok ? 'var(--success)' : 'var(--danger, #C0392B)'; m.classList.remove('hidden'); m.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  if (!wLines().length) return say('Үг оруулна уу');
  const { arr, errs } = wCheck();
  if (errs.length) return say(errs.slice(0, 3).join(' · ') + (errs.length > 3 ? ` · …дахин ${errs.length - 3}` : ''));
  const btn = e.submitter || $('#wform button[type=submit]'); btn.disabled = true;
  try { await DW.addWords(arr); $('#wtext').value = ''; $('#wprev').textContent = ''; say(`${arr.length} үг нэмлээ ✓`, true); await drawWords(); } catch (err) { say(DW.friendly(err)); }
  btn.disabled = false;
});
$('#wlist').addEventListener('click', async e => { const d = e.target.closest('[data-wdel]'); if (!d || !confirm('Энэ үгийг устгах уу?')) return; await DW.deleteWord(d.dataset.wdel); await drawWords(); });
async function drawVS() {
  const L = (await DW.listVStats()).filter(v => v.points > 0).sort((a, b) => b.points - a.points || b.words - a.words);
  $('#vscnt').textContent = L.length ? `· ${L.length} сурагч` : '';
  $('#vslist').innerHTML = L.length ? L.slice(0, 100).map((v, i) => { const t = DW.titleOf(v.words).t, sk = DW.curStreak(v); return `<div class="pli"><b>${['🥇', '🥈', '🥉'][i] || '#' + (i + 1)} ${DW.esc(v.name || 'Сурагч')} <small class="muted">· ${t[2]} ${t[1]}</small></b><span class="muted">${v.words} үг · ${v.points} оноо · 🔥 ${sk} · ${v.days} өдөр${v.lastDay ? ' · сүүлд ' + DW.esc(v.lastDay) : ''}</span><button class="sbtn" type="button" data-vm="${DW.esc(v.uid)}" style="justify-self:start">Алдсан үгс</button></div>`; }).join('') : '<p class="muted">Одоогоор чэллэнж хийсэн сурагч алга.</p>';
}
async function drawVM() {
  const L = await DW.listVMiss(), agg = {};
  L.forEach(v => Object.values(v.words || {}).forEach(w => { const a = agg[w.kr] = agg[w.kr] || { kr: w.kr, mn: w.mn, n: 0, who: 0 }; a.n += w.n; a.who++; }));
  const T = Object.values(agg).sort((a, b) => b.n - a.n).slice(0, 15);
  $('#vmtop').innerHTML = T.length ? T.map((a, i) => `<div class="pli"><b>#${i + 1} <span class="kr">${DW.esc(a.kr)}</span> <small class="muted">· ${DW.esc(a.mn)}</small></b><span class="muted">${a.n} удаа алдсан · ${a.who} сурагч</span></div>`).join('') : '<p class="muted">Одоогоор алдсан үг бүртгэгдээгүй байна.</p>';
  window.VMISS = Object.fromEntries(L.map(v => [v.uid, v.words || {}]));
}
$('#vslist').addEventListener('click', e => {
  const b = e.target.closest('[data-vm]'); if (!b) return; const w = Object.values((window.VMISS || {})[b.dataset.vm] || {}).sort((x, y) => y.n - x.n);
  const nx = b.nextElementSibling; if (nx && nx.classList.contains('vmw')) { nx.remove(); return; }
  b.insertAdjacentHTML('afterend', `<div class="vmw muted" style="padding:6px 0 10px;font-size:14px">${w.length ? w.slice(0, 30).map(x => `<span class="kr">${DW.esc(x.kr)}</span> — ${DW.esc(x.mn)} (${x.n}×)`).join('<br>') : 'Алдсан үг алга'}</div>`);
});
drawVS().then(drawVM).catch(e => { $('#vslist').innerHTML = `<div class="alert">${DW.esc(DW.friendly(e))}</div>`; });
drawWords().catch(e => { $('#wlist').innerHTML = `<div class="alert">${DW.esc(DW.friendly(e))}</div>`; });

// ---- Багш нарын танилцуулга ----
let TS = [], TPHOTO = '';
const tPrev = () => { $('#tprev').classList.toggle('hidden', !TPHOTO); if (TPHOTO) $('#tprev img').src = TPHOTO; };
const tMsg = (t, ok) => { const m = $('#tmsg'); m.textContent = t || ''; m.classList.toggle('hidden', !t); m.style.color = ok ? 'var(--success)' : ''; };
const tReset = () => { $('#tform').reset(); $('#tid').value = ''; TPHOTO = ''; $('#tpub').checked = true; $('#tsave').textContent = 'Багш нэмэх'; $('#tcancel').classList.add('hidden'); $('#f-tname').classList.remove('err'); tPrev(); tMsg(''); };
async function loadTs() {
  TS = await DW.listTProfiles(true);
  $('#tlist').innerHTML = TS.map(t => `<div class="pli lpli">${t.photo ? `<img src="${DW.esc(t.photo)}" alt="" style="width:46px;height:46px;border-radius:50%;object-fit:cover">` : `<span class="tav" style="width:46px;height:46px;border-radius:50%;font-size:16px">${DW.esc(DW.initials({ name: t.name }))}</span>`}
    <b title="${DW.esc(t.name)}">${DW.esc(t.name)} <small class="muted">· ${DW.esc(t.title || '—')}</small></b>
    ${t.published ? '' : '<small class="muted">Ноорог</small>'}<button class="sbtn" data-tedit="${DW.esc(t.id)}">Засах</button><button class="sbtn" data-tdel="${DW.esc(t.id)}">Устгах</button></div>`).join('')
    || '<p class="muted">Багш алга. Дээрх формоор эхний багшаа нэмнэ үү.</p>';
}
$('#tfile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || !f.type.startsWith('image/')) return;
  tMsg('Зураг бэлдэж байна…');
  try { TPHOTO = await DW.imgData(f, 720, 180000); tPrev(); tMsg(''); } catch (err) { tMsg(err.message); }
};
$('#trm').onclick = () => { TPHOTO = ''; tPrev(); };
$('#tlist').onclick = async e => {
  const ed = e.target.closest('[data-tedit]'), del = e.target.closest('[data-tdel]');
  if (ed) {
    const t = TS.find(x => x.id === ed.dataset.tedit); if (!t) return;
    $('#tid').value = t.id; $('#tname').value = t.name || ''; $('#ttitle').value = t.title || ''; $('#texp').value = t.exp || ''; $('#tsub').value = t.subjects || '';
    $('#tbio').value = t.bio || ''; $('#torder').value = t.order ?? ''; $('#tpub').checked = !!t.published; TPHOTO = t.photo || ''; tPrev(); tMsg('');
    $('#tsave').textContent = 'Хадгалах'; $('#tcancel').classList.remove('hidden'); $('#tform').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (del) {
    const t = TS.find(x => x.id === del.dataset.tdel);
    if (!t || !confirm(`«${t.name}» багшийг устгах уу?`)) return;
    del.disabled = true;
    try { await DW.deleteTProfile(t.id); await loadTs(); } catch (err) { alert(DW.friendly(err)); del.disabled = false; }
  }
};
$('#tcancel').onclick = tReset;
$('#tform').onsubmit = async e => {
  e.preventDefault();
  const name = $('#tname').value.trim();
  $('#f-tname').classList.toggle('err', !name); if (!name) return;
  const btn = $('#tsave'); btn.disabled = true;
  try {
    const o = $('#torder').value;
    const data = { name, title: $('#ttitle').value.trim(), exp: $('#texp').value.trim(), subjects: $('#tsub').value.trim(), bio: $('#tbio').value.trim(), photo: TPHOTO, order: o === '' ? TS.length + 1 : +o, published: $('#tpub').checked };
    if ($('#tid').value) data.id = $('#tid').value;
    await DW.saveTProfile(data);
    tReset(); tMsg('Хадгаллаа ✓', true); setTimeout(() => tMsg(''), 2500); await loadTs();
  } catch (err) { tMsg(DW.friendly(err)); }
  btn.disabled = false;
};
loadTs().catch(e => { $('#tlist').innerHTML = `<div class="alert">${DW.esc(DW.friendly(e))}</div>`; });

// Нэвтэрсний дараах эхний хүсэлт заримдаа эрхгүй гэж буцдаг: token шинэчлээд нэг удаа дахин оролдоно
await load().catch(async e => { if (DW.checkVerified) await DW.checkVerified().catch(() => {}); return load(); }).catch(e => {
  $('#users').innerHTML = `<tr><td colspan="8"><div class="alert">${DW.esc(DW.friendly(e))}</div></td></tr>`; $('#rows').innerHTML = `<tr><td colspan="7"><div class="alert">${DW.esc(DW.friendly(e))}</div></td></tr>`; });
}

document.querySelector('[data-out2]')?.addEventListener('click', async e => { e.preventDefault(); if (!confirm('Системээс гарах уу?')) return; await DW.signOut(); location.replace(DW.base()); });

// ---- Ангийн цагийн хуваарь ----
let SH = DW.shifts().map(x => ({ ...x }));
const drawSh = () => {
  $('#shRows').innerHTML = SH.map((x, i) => `<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:10px"><input data-shn="${i}" maxlength="40" value="${DW.esc(x.name)}" placeholder="Өглөөний анги" aria-label="Ангийн нэр"><input data-sht="${i}" maxlength="30" value="${DW.esc(x.time)}" placeholder="08:00–10:00" aria-label="Цаг"><button class="sbtn sbtn--del" type="button" data-shd="${i}">Устгах</button></div>`).join('');
  $('#shAdd').disabled = SH.length >= 6;
};
drawSh();
$('#shRows').addEventListener('input', e => { const n = e.target.dataset.shn, t = e.target.dataset.sht; if (n !== undefined) SH[n].name = e.target.value; if (t !== undefined) SH[t].time = e.target.value; });
$('#shRows').addEventListener('click', e => { const d = e.target.closest('[data-shd]'); if (d && SH.length > 1) { SH.splice(+d.dataset.shd, 1); drawSh(); } });
$('#shAdd').onclick = () => { if (SH.length < 6) { SH.push({ name: '', time: '' }); drawSh(); } };
$('#shSave').onclick = async () => {
  const L = SH.map(x => ({ name: x.name.trim(), time: x.time.trim() })), m = $('#shMsg');
  if (L.some(x => !x.name || !x.time)) { m.textContent = 'Нэр, цаг хоёуланг бөглөнө үү'; m.style.color = 'var(--accent)'; return; }
  try { await DW.saveSchedule(L); DW.schedule = L; m.textContent = 'Хадгаллаа ✓'; m.style.color = 'var(--success)'; } catch (err) { m.textContent = DW.friendly(err); m.style.color = 'var(--accent)'; }
};
