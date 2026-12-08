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
  const head = ['Код', 'Нэр', 'Утас', 'Имэйл', 'Курс', 'Цаг', 'Түвшин', 'Дүн', 'Огноо', 'Төлөв', 'Тэмдэглэл'];
  const rows = filtered().map(e => [e.id, e.name, e.phone, e.email, e.courseName, e.time, e.level, e.price, DW.date(e.createdAt), e.status === 'paid' ? 'Төлөгдсөн' : 'Төлөгдөөгүй', e.note || '']);
  const csv = '﻿' + [head, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'dreamway-burtgel.csv'; a.click();
};

await load().catch(e => { $('#rows').innerHTML = `<tr><td colspan="7"><div class="alert">${DW.esc(DW.friendly(e))}</div></td></tr>`; });
}
