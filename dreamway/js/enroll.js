import { renderPay } from './pay.js?v=3';
const DW = window.DW;
const $ = s => document.querySelector(s);

const user = await DW.requireUser();
const form = $('#form'), course = $('#course');
const C = DW.courses;
const narrow = matchMedia('(max-width: 420px)').matches; // утсан дээр үнэ таслагдахгүйн тулд (үнэ доорх «Таны сонголт»-д харагдана)
Object.entries(C).filter(([, c]) => !c.hidden).forEach(([k, c]) => course.insertAdjacentHTML('beforeend', `<option value="${k}">${DW.esc(c.name)}${narrow ? '' : ' · ' + DW.money(c.price)}</option>`));

const pre = new URLSearchParams(location.search).get('course');
if (pre && C[pre]) course.value = pre;

let prof = null;
try { prof = await DW.getProfile(user.uid); } catch (e) { console.warn(e); }
form.name.value = (prof && prof.name) || user.name || '';
form.phone.value = (prof && prof.phone) || '';
$('#who').textContent = user.email;
$('#loading').classList.add('hidden'); form.classList.remove('hidden');

function sync() {
  const c = C[course.value];
  $('#sCourse').textContent = c ? c.name : '—';
  $('#sPrice').textContent = c ? DW.money(c.price) : '—';
  $('#sTime').textContent = form.time.value;
  $('#sLevel').textContent = form.level.value;
}
form.addEventListener('input', sync); form.addEventListener('change', sync); sync();

const phone = $('#phone');
phone.addEventListener('input', () => { phone.value = phone.value.replace(/\D/g, '').slice(0, 8); });
form.querySelectorAll('input,select').forEach(el => el.addEventListener('input', () => el.closest('.fld') && el.closest('.fld').classList.remove('err')));
const check = (id, ok) => { $('#f-' + id).classList.toggle('err', !ok); return ok; };

form.addEventListener('submit', async e => {
  e.preventDefault();
  const ok = [check('name', form.name.value.trim().length >= 2), check('phone', /^[6-9]\d{7}$/.test(phone.value)), check('course', !!C[course.value])].every(Boolean);
  if (!ok) { const f = document.querySelector('.fld.err input, .fld.err select'); f && f.focus(); return; }
  const btn = $('#submit'); btn.disabled = true; btn.innerHTML = '<span class="spin" style="border-top-color:#fff"></span> Хадгалж байна…';
  $('#err').classList.add('hidden');
  try {
    const name = form.name.value.trim();
    // профайлыг шинэчилнэ (дараагийн удаа автоматаар бөглөгдөнө)
    if (!prof || prof.name !== name || prof.phone !== phone.value) { try { await DW.saveProfile(user.uid, { name, phone: phone.value }); } catch (e2) { console.warn(e2); } }
    const c = C[course.value];
    const en = await DW.createEnrollment({
      uid: user.uid, email: user.email, name, phone: phone.value,
      course: course.value, courseName: c.name, price: c.price,
      time: form.time.value, level: form.level.value, note: form.msg.value.trim().slice(0, 500),
    });
    form.classList.add('hidden'); $('#payStep').classList.remove('hidden'); $('#s2').classList.add('on');
    scrollTo({ top: 0, behavior: 'smooth' });
    renderPay($('#payBox'), en, () => {
      $('#payStep').classList.add('hidden'); $('#done').classList.remove('hidden'); $('#s3').classList.add('on');
      $('#code').textContent = en.id;
      $('#doneText').textContent = `${name}, таны «${c.name}» сургалтын суудал баталгаажлаа. Бид ${phone.value} дугаарт холбогдож хичээлийн мэдээллийг өгнө.`;
      scrollTo({ top: 0, behavior: 'smooth' });
    });
  } catch (err) {
    $('#err').textContent = DW.friendly(err); $('#err').classList.remove('hidden');
    btn.disabled = false; btn.innerHTML = 'Үргэлжлүүлэх · төлбөр <span class="arr">→</span>';
  }
});
