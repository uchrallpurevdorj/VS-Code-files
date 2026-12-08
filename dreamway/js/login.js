const DW = window.DW;
const $ = s => document.querySelector(s);
await DW.ready;

const params = new URLSearchParams(location.search);
const next = (() => { const n = params.get('next') || ''; return n.startsWith('/') && !n.startsWith('//') ? n : ''; })();
const go = () => location.replace(next || DW.base() + (DW.isAdmin ? 'admin/' : 'account/'));
if (DW.user) go();

let tab = params.get('tab') === 'up' ? 'up' : 'in';
const form = $('#form');
function setTab(t) {
  tab = t;
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  document.querySelectorAll('.up-only').forEach(e => e.classList.toggle('hidden', t !== 'up'));
  document.querySelectorAll('.in-only').forEach(e => e.classList.toggle('hidden', t !== 'in'));
  $('#go').textContent = t === 'up' ? 'Бүртгэл үүсгэх' : 'Нэвтрэх';
  $('#ttl').textContent = t === 'up' ? 'Бүртгэл үүсгэх' : 'Тавтай морил';
  $('#pw').autocomplete = t === 'up' ? 'new-password' : 'current-password';
  msg('');
  document.querySelectorAll('.fld.err').forEach(f => f.classList.remove('err'));
}
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => setTab(b.dataset.tab));
setTab(tab);
if (next.includes('enroll')) $('#sub').textContent = 'Сургалтад бүртгүүлэхийн тулд эхлээд нэвтэрнэ үү.';

function msg(t, ok) { const m = $('#msg'); m.textContent = t; m.classList.toggle('hidden', !t); m.classList.toggle('alert--ok', !!ok); }
const check = (id, ok) => { $('#f-' + id).classList.toggle('err', !ok); return ok; };
$('#phone').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8); });
form.querySelectorAll('input').forEach(i => i.addEventListener('input', () => i.closest('.fld').classList.remove('err')));
$('#eye').onclick = () => { const p = $('#pw'); p.type = p.type === 'password' ? 'text' : 'password'; $('#eye').textContent = p.type === 'password' ? 'Харах' : 'Нуух'; };

function busy(b, label) { const g = $('#go'); g.disabled = b; g.innerHTML = b ? '<span class="spin" style="border-top-color:#fff"></span>' : label; }

form.addEventListener('submit', async e => {
  e.preventDefault(); msg('');
  const email = $('#email').value.trim(), pw = $('#pw').value;
  const v = [check('email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)), check('pw', pw.length >= 6)];
  if (tab === 'up') v.push(check('name', $('#name').value.trim().length >= 2), check('phone', /^[6-9]\d{7}$/.test($('#phone').value)));
  if (!v.every(Boolean)) return;
  const label = $('#go').textContent; busy(true);
  try {
    if (tab === 'up') await DW.signUp({ email, password: pw, name: $('#name').value.trim(), phone: $('#phone').value });
    else await DW.signIn(email, pw);
    // signIn/signUp-ийн дараа onAuth DW.user-ийг шинэчилнэ
    await new Promise(r => { if (DW.user) r(); else document.addEventListener('dw:auth', r, { once: true }); });
    go();
  } catch (err) {
    msg(DW.friendly(err)); busy(false, label);
    if (err.code === 'auth/email-already-in-use') setTimeout(() => { setTab('in'); msg(DW.friendly(err)); }, 50);
  }
});

$('#google').onclick = async () => {
  msg('');
  try { await DW.signInGoogle(); await new Promise(r => { if (DW.user) r(); else document.addEventListener('dw:auth', r, { once: true }); }); go(); }
  catch (err) { msg(DW.friendly(err)); }
};

$('#forgot').onclick = async () => {
  const email = $('#email').value.trim();
  if (!check('email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))) { msg('Эхлээд имэйлээ бичнэ үү.'); return; }
  try { await DW.resetPassword(email); msg(DW.mode === 'demo' ? 'Demo горимд имэйл илгээгдэхгүй.' : 'Нууц үг сэргээх холбоос имэйл рүү тань очлоо.', true); }
  catch (err) { msg(DW.friendly(err)); }
};

if (DW.mode === 'demo') {
  const n = $('#demoNote'); n.style.display = 'block';
  n.innerHTML = '<b>Demo горим:</b> бүртгэл зөвхөн энэ хөтөч дээр хадгалагдана. Админ туршилт: <b>admin@demo.mn</b> / <b>admin123</b>';
}
