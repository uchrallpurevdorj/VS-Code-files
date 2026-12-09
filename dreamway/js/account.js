import { renderPay } from './pay.js?v=3';
const DW = window.DW;
const $ = s => document.querySelector(s);
const user = await DW.requireUser();
const KR = { basic: '가나다', intensive: '시험', online: '온라인' };

async function loadProfile() {
  const p = (await DW.getProfile(user.uid)) || {};
  const name = p.name || user.name || '';
  $('#hello').textContent = name ? `Сайн байна уу, ${name.split(' ').pop()}!` : 'Сайн байна уу!';
  $('#pName').textContent = name || 'Нэргүй';
  $('#pEmail').textContent = user.email;
  $('#av').textContent = DW.initials({ name, email: user.email });
  $('#name').value = name; $('#phone').value = p.phone || '';
}

async function loadEnrollments() {
  const list = await DW.myEnrollments(user.uid);
  const box = $('#enl');
  if (!list.length) { box.innerHTML = '<div class="empty">Одоогоор сургалтад бүртгүүлээгүй байна.<br><a class="btn btn--accent" href="../enroll/">Сургалт сонгох →</a></div>'; return; }
  box.innerHTML = list.map(e => `
    <div class="en">
      <span class="en__ic c-${DW.esc(e.course)} kr">${KR[e.course] || '한'}</span>
      <div><b>${DW.esc(e.courseName)}</b><small>${DW.esc(e.time)} · код <b style="display:inline;font-size:inherit;color:var(--primary)">${DW.esc(e.id)}</b> · ${DW.date(e.createdAt)}</small></div>
      <div class="en__r">
        ${e.status === 'paid' ? `<span class="badge badge--success">Төлөгдсөн ✓</span><small>${DW.money(e.price)}</small>`
          : `<span class="badge badge--accent">Төлөгдөөгүй</span><button class="sbtn sbtn--ok" data-pay="${DW.esc(e.id)}">Төлөх · ${DW.money(e.price)}</button>`}
      </div>
    </div>`).join('');
  box.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => openPay(list.find(x => x.id === b.dataset.pay)));
}

let stopPay = null;
function openPay(en) {
  stopPay && stopPay();
  $('#paySec').classList.remove('hidden');
  stopPay = renderPay($('#payBox'), en, async () => {
    $('#payBox').innerHTML = '<div class="alert alert--ok" style="margin:0">Төлбөр орлоо! ' + DW.esc(en.id) + ' бүртгэл баталгаажлаа ✓</div>';
    await loadEnrollments(); await safe(loadAccess);
  });
  $('#paySec').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
$('#payClose').onclick = () => { stopPay && stopPay(); $('#paySec').classList.add('hidden'); };

async function loadTests() {
  const t = await DW.myTests(user.uid);
  const box = $('#tests');
  if (!t.length) { box.innerHTML = '<div class="empty">Тест өгөөгүй байна. Дасгал эсвэл EPS жишиг тест өгч оноогоо хадгалаарай.<br><a class="btn" href="../test/">Тест өгөх →</a></div>'; return; }
  const last = t.slice(0, 10).reverse();
  const best = Math.max(...t.map(x => x.score / x.total));
  box.innerHTML = `
    <div class="bars">${last.map(x => `<span class="${x.score / x.total === best ? 'hi' : ''}" style="height:${Math.max(6, x.score / x.total * 100)}%"><i>${x.score}</i></span>`).join('')}</div>
    <p class="muted" style="font-size:14px;margin:0 0 12px">Сүүлийн ${last.length} тест · хамгийн өндөр <b style="color:var(--primary)">${Math.round(best * 100)}%</b> · нийт ${t.length} удаа</p>
    <div class="tl">${t.slice(0, 5).map(x => `<div><span>${DW.date(x.createdAt)} · ${x.mode === 'eps' ? 'EPS жишиг' : 'Дасгал'}</span><b>${x.mode === 'eps' ? Math.round(x.score / x.total * 200) + '/200 · ' : ''}${x.score}/${x.total}</b></div>`).join('')}</div>`;
}

$('#phone').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8); });
$('#pform').addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('#name').value.trim(), phone = $('#phone').value;
  const a = name.length >= 2, b = !phone || /^[6-9]\d{7}$/.test(phone);
  $('#f-name').classList.toggle('err', !a); $('#f-phone').classList.toggle('err', !b);
  if (!a || !b) return;
  const btn = $('#psave'); btn.disabled = true;
  try { await DW.saveProfile(user.uid, { name, phone }); btn.textContent = 'Хадгалагдлаа ✓'; await loadProfile(); }
  catch (err) { btn.textContent = DW.friendly(err); }
  setTimeout(() => { btn.disabled = false; btn.textContent = 'Хадгалах'; }, 1800);
});
$('#out').onclick = async () => { await DW.signOut(); location.replace(DW.base()); };

// «Миний хичээл» картад эрхийн төлөв
async function loadAccess() {
  $('#admCard').classList.toggle('hidden', !DW.isAdmin);
  const c = await DW.myAccess(user.uid), card = $('.pc--les');
  const open = c.length || DW.isAdmin || await DW.isTeacher(user.uid);
  card.classList.toggle('is-locked', !open);
  $('#lesInfo').innerHTML = open ? '<b style="display:inline;font-size:inherit;color:var(--success)">Нээлттэй ✓</b> · ' + c.map(k => DW.esc((DW.courses[k] || {}).name || k)).join(', ')
    : '🔒 Сургалтын төлбөр төлөгдсөний дараа нээгдэнэ.';
}
const safe = (f, el) => f().catch(e => { console.error(e); if (el) $(el).innerHTML = `<div class="alert">${DW.esc(DW.friendly(e))}</div>`; });
await Promise.all([safe(loadProfile), safe(loadEnrollments, '#enl'), safe(loadTests, '#tests'), safe(loadAccess)]);
const pay = new URLSearchParams(location.search).get('pay');
if (pay) { const l = await DW.myEnrollments(user.uid); const en = l.find(x => x.id === pay && x.status !== 'paid'); en && openPay(en); }
