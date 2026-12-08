(() => {
  const $ = s => document.querySelector(s);
  const form = $('#form'), course = $('#course');
  const names = { basic: 'Анхан шат', intensive: 'Эрчимжүүлсэн', online: 'Онлайн + танхим' };
  const fmt = n => '₮' + n.toLocaleString('en-US');

  const pre = new URLSearchParams(location.search).get('course');
  if (pre && names[pre]) course.value = pre;

  function sync() {
    const opt = course.selectedOptions[0];
    $('#sCourse').textContent = names[course.value] || '—';
    $('#sPrice').textContent = opt && opt.dataset.price ? fmt(+opt.dataset.price) : '—';
    $('#sTime').textContent = form.time.value;
    $('#sLevel').textContent = form.level.value;
  }
  form.addEventListener('input', sync); form.addEventListener('change', sync); sync();

  const phone = $('#phone');
  phone.addEventListener('input', () => { phone.value = phone.value.replace(/\D/g, '').slice(0, 8); });

  function check(id, ok) { $('#f-' + id).classList.toggle('err', !ok); return ok; }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = [check('name', form.name.value.trim().length >= 2), check('phone', /^[6-9]\d{7}$/.test(phone.value)), check('course', !!course.value)].every(Boolean);
    if (!ok) { const f = document.querySelector('.fld.err input, .fld.err select'); f && f.focus(); return; }
    const code = 'DW-' + Math.floor(1000 + Math.random() * 9000);
    $('#code').textContent = code;
    $('#doneText').textContent = `${form.name.value.trim()}, таны «${names[course.value]}» курсийн бүртгэл хүлээн авлаа. Бид ${phone.value} дугаарт удахгүй холбогдоно.`;
    drawQR(code);
    form.classList.add('hidden'); $('#done').classList.remove('hidden');
    $('#s2').classList.add('on'); $('#s3').classList.add('on');
    scrollTo({ top: 0, behavior: 'smooth' });
  });
  form.querySelectorAll('input,select').forEach(el => el.addEventListener('input', () => el.closest('.fld').classList.remove('err')));

  $('#copy').addEventListener('click', async () => {
    const b = $('#copy');
    try { await navigator.clipboard.writeText($('#code').textContent); b.textContent = 'Хуулагдлаа ✓'; }
    catch { b.textContent = $('#code').textContent; }
    setTimeout(() => { b.textContent = 'Код хуулах'; }, 2000);
  });

  // decorative pseudo-QR (demo only) seeded by code
  function drawQR(seed) {
    let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => (h = (h * 1103515245 + 12345) >>> 0) / 4294967296;
    let s = '<rect width="21" height="21" fill="#fff"/>';
    const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#123C8C"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#123C8C"/>`;
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      const inF = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
      if (!inF && rnd() > .52) s += `<rect x="${x}" y="${y}" width="1" height="1" fill="#0F1B3D"/>`;
    }
    $('#qr').innerHTML = s + finder(0, 0) + finder(14, 0) + finder(0, 14);
  }
})();
