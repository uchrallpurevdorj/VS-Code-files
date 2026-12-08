const DW = window.DW;
const $ = s => document.querySelector(s);
const user = await DW.requireUser();
$('#loading').classList.add('hidden');
if (!DW.isAdmin) $('#deny').classList.remove('hidden');
else {
$('#app').classList.remove('hidden');

Object.entries(DW.courses).forEach(([k, c]) => $('#fCourse').insertAdjacentHTML('beforeend', `<option value="${k}">${DW.esc(c.name)}</option>`));
let EN = [], US = [];

async function load() {
  [EN, US] = await Promise.all([DW.allEnrollments(), DW.allUsers()]);
  const paid = EN.filter(e => e.status === 'paid');
  $('#stU').textContent = US.filter(u => !DW.isAdminEmail(u.email)).length;
  $('#stE').textContent = EN.length;
  $('#stR').textContent = DW.money(paid.reduce((s, e) => s + (+e.price || 0), 0));
  $('#stP').textContent = EN.length - paid.length;
  draw();
  const cnt = {}; EN.forEach(e => { cnt[e.uid] = (cnt[e.uid] || 0) + 1; });
  $('#users').innerHTML = US.filter(u => !DW.isAdminEmail(u.email)).map(u => `<tr><td><b>${DW.esc(u.name || '—')}</b></td><td>${DW.esc(u.email)}</td><td>${u.phone ? `<a href="tel:${DW.esc(u.phone)}">${DW.esc(u.phone)}</a>` : '—'}</td><td>${DW.date(u.createdAt)}</td><td>${cnt[u.uid] || 0}</td></tr>`).join('')
    || '<tr><td colspan="5" class="muted">Сурагч бүртгүүлээгүй байна</td></tr>';
}

function filtered() {
  const q = $('#q').value.trim().toLowerCase(), st = $('#fStatus').value, c = $('#fCourse').value;
  return EN.filter(e => (!st || e.status === st) && (!c || e.course === c) &&
    (!q || [e.id, e.name, e.phone, e.email].some(v => String(v || '').toLowerCase().includes(q))));
}
function draw() {
  const l = filtered();
  $('#rows').innerHTML = l.map(e => `<tr>
    <td class="code-s">${DW.esc(e.id)}</td>
    <td><b>${DW.esc(e.name)}</b><br><small class="muted">${DW.esc(e.phone)} · ${DW.esc(e.email)}</small></td>
    <td>${DW.esc(e.courseName)}<br><small class="muted">${DW.esc(e.time)} · ${DW.esc(e.level)}</small>${e.note ? `<br><small class="muted" title="${DW.esc(e.note)}">“${DW.esc(e.note.slice(0, 40))}${e.note.length > 40 ? '…' : ''}”</small>` : ''}</td>
    <td><b>${DW.money(e.price)}</b></td>
    <td>${DW.date(e.createdAt)}</td>
    <td>${e.status === 'paid' ? `<span class="badge badge--success">Төлөгдсөн${e.paidBy === 'qpay' ? ' · QPay' : ''}</span>` : '<span class="badge badge--accent">Төлөгдөөгүй</span>'}</td>
    <td>${e.status === 'paid' ? `<button class="sbtn" data-unpay="${DW.esc(e.id)}">Буцаах</button>` : `<button class="sbtn sbtn--ok" data-pay="${DW.esc(e.id)}">Төлөгдсөн болгох</button>`}</td>
  </tr>`).join('') || '<tr><td colspan="7" class="muted">Бүртгэл олдсонгүй</td></tr>';
  document.querySelectorAll('[data-pay],[data-unpay]').forEach(b => b.onclick = async () => {
    const id = b.dataset.pay || b.dataset.unpay, paid = !!b.dataset.pay;
    if (!paid && !confirm(`${id} бүртгэлийг «Төлөгдөөгүй» болгох уу?`)) return;
    b.disabled = true;
    try { await DW.setPaid(id, paid); await load(); } catch (e) { alert(DW.friendly(e)); b.disabled = false; }
  });
}
['#q', '#fStatus', '#fCourse'].forEach(s => $(s).addEventListener('input', draw));

$('#csv').onclick = () => {
  const head = ['Код', 'Нэр', 'Утас', 'Имэйл', 'Сургалт', 'Цаг', 'Түвшин', 'Дүн', 'Огноо', 'Төлөв', 'Тэмдэглэл'];
  const rows = filtered().map(e => [e.id, e.name, e.phone, e.email, e.courseName, e.time, e.level, e.price, DW.date(e.createdAt), e.status === 'paid' ? 'Төлөгдсөн' : 'Төлөгдөөгүй', e.note || '']);
  const csv = '﻿' + [head, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'dreamway-burtgel.csv'; a.click();
};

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

await load().catch(e => { $('#rows').innerHTML = `<tr><td colspan="7"><div class="alert">${DW.esc(DW.friendly(e))}</div></td></tr>`; });
}
