import { renderPay } from './pay.js?v=4';
const DW = window.DW;
const $ = s => document.querySelector(s);

const user = await DW.requireUser();
const form = $('#form'), course = $('#course');
const C = DW.courses;
Object.entries(C).filter(([, c]) => !c.hidden).forEach(([k, c]) => course.insertAdjacentHTML('beforeend', `<option value="${k}"${c.seats <= 0 ? ' disabled' : ''}>${DW.esc(c.name)}${c.seats <= 0 ? ' — суудал дүүрсэн' : ''}</option>`));

const pre = new URLSearchParams(location.search).get('course');
if (pre && C[pre] && !(C[pre].seats <= 0)) course.value = pre;

let prof = null;
try { prof = await DW.getProfile(user.uid); } catch (e) { console.warn(e); }
form.name.value = (prof && prof.name) || user.name || '';
form.phone.value = (prof && prof.phone) || '';
$('#who').textContent = user.email;
// Цаг, тайлбар, хугацаа, үнэ бүгд сонгосон сургалтын картаас
let months = +(new URLSearchParams(location.search).get('m')) || 0;
const tier = () => { const c = C[course.value]; return c ? DW.courseTiers(c).find(t => t.m === months) : null; };
function drawDurs() {
  const c = C[course.value], L = c ? DW.courseTiers(c) : [];
  if (L.length && !L.some(t => t.m === months)) months = L[0].m;
  const one = L.find(t => t.m === 1);
  $('#f-dur').classList.toggle('hidden', !L.length);
  $('#durs').innerHTML = L.map(t => { const save = one && t.m > 1 ? one.price * t.m - t.price : 0; return `<label class="dur${t.m === months ? ' on' : ''}"><input type="radio" name="dur" value="${t.m}"${t.m === months ? ' checked' : ''}><b>${t.m} сар</b><span>${DW.money(t.price)}</span>${save > 0 ? `<small style="display:block;color:var(--success);font-weight:800">${DW.money(save)} хэмнэнэ</small>` : ''}</label>`; }).join('');
}
$('#durs').addEventListener('change', e => { months = +e.target.value; drawDurs(); sync(); });
const noTime = $('#shiftChips').innerHTML;
function drawTimes() {
  const c = C[course.value], box = $('#shiftChips'), prev = form.time.value;
  const L = c ? DW.courseTimes(c) : [];
  box.innerHTML = L.length ? L.map(v => `<label class="chip"><input type="radio" name="time" value="${DW.esc(v)}"${v === prev ? ' checked' : ''}><span>${DW.esc(v)}</span></label>`).join('') : c ? '<label class="chip"><input type="radio" name="time" value="Цаг тохиролцоно" checked><span>Цаг тохиролцоно</span></label>' : noTime;
  if (!box.querySelector('input:checked')) box.querySelector('input').checked = true;
  $('#cInfo').textContent = (c && c.info) || '';
  $('#cInfo').classList.toggle('hidden', !(c && c.info));
}
course.addEventListener('change', () => { drawTimes(); drawDurs(); });
drawTimes(); drawDurs();
if (pre && C[pre] && C[pre].seats <= 0) { $('#cInfo').textContent = `«${C[pre].name}» сургалтын суудал дүүрсэн байна. Өөр сургалт сонгох эсвэл 8804-3323 руу залгана уу.`; $('#cInfo').classList.remove('hidden'); }
$('#loading').classList.add('hidden'); form.classList.remove('hidden');

function sync() {
  const c = C[course.value];
  $('#sCourse').textContent = c ? c.name : '—';
  $('#sDur').textContent = tier() ? months + ' сар' : '—';
  $('#sPrice').textContent = tier() ? DW.money(tier().price) : '—';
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
  const ok = [check('name', form.name.value.trim().length >= 2), check('phone', /^[6-9]\d{7}$/.test(phone.value)), check('course', !!C[course.value] && !(C[course.value].seats <= 0))].every(Boolean);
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
      course: course.value, courseName: c.name, months, price: tier().price,
      time: form.time.value, level: form.level.value, note: form.msg.value.trim().slice(0, 500),
    });
    form.classList.add('hidden'); $('#payStep').classList.remove('hidden'); $('#s2').classList.add('on');
    scrollTo({ top: 0, behavior: 'smooth' });
    renderPay($('#payBox'), en, info => {
      $('#payStep').classList.add('hidden'); $('#done').classList.remove('hidden'); $('#s3').classList.add('on');
      $('#code').textContent = en.id;
      const rest = info && info.balance > 0 ? ` Үлдэгдэл ${DW.money(info.balance)}-ийг «Миний хуудас» → Төлбөр хэсгээс хүссэн үедээ төлнө.` : '';
      $('#doneText').textContent = `${name}, таны «${c.name}» (${en.months} сар) сургалтын суудал баталгаажлаа.${rest} Бид ${phone.value} дугаарт холбогдож хичээлийн мэдээллийг өгнө.`;
      scrollTo({ top: 0, behavior: 'smooth' });
    });
  } catch (err) {
    $('#err').textContent = DW.friendly(err); $('#err').classList.remove('hidden');
    btn.disabled = false; btn.innerHTML = 'Үргэлжлүүлэх · төлбөр <span class="arr">→</span>';
  }
});
