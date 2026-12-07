// Ichiban Catering — order flow: set + people → 50% deposit → details
(() => {
  const SETS = {
    1: { name: 'SET 1', price: 39000, img: '../assets/set1.jpg' },
    2: { name: 'SET 2', price: 59000, img: '../assets/set2.jpg' },
    3: { name: 'SET 3', price: 79000, img: '../assets/set3.jpg' },
  };
  const MIN = 15, MAX = 1000;
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);
  const go = (el, block) => { if (!el) return; if (window.__lenis) window.__lenis.scrollTo(el, { offset: block === 'center' ? -innerHeight / 3 : -100 }); else el.scrollIntoView({ behavior: 'smooth', block: block || 'start' }); };
  const fmt = n => '₮' + Math.round(n).toLocaleString('en-US');

  const qs = new URLSearchParams(location.search);
  const state = { set: SETS[qs.get('set')] ? +qs.get('set') : 1, people: 50, tables: 'Тийм', step: 1 };

  const people = $('#people'), range = $('#peopleRange'), pErr = $('#peopleErr');

  function out(key, val, attr) {
    $$(`[data-out="${key}"]`).forEach(el => attr ? el.setAttribute(attr, val) : (el.textContent = val));
  }

  function render() {
    const s = SETS[state.set];
    const total = s.price * state.people;
    const dep = total / 2;
    out('set', s.name); out('img', s.img, 'src');
    out('line', `${fmt(s.price)} × ${state.people} хүн`);
    out('unit', fmt(s.price)); out('people', state.people);
    out('total', fmt(total)); out('deposit', fmt(dep)); out('rest', fmt(total - dep));
    $$('.opt').forEach(o => {
      const on = +o.dataset.set === state.set;
      o.classList.toggle('on', on); o.setAttribute('aria-checked', on);
    });
  }

  function setPeople(v, fromRange) {
    let n = parseInt(v, 10);
    if (isNaN(n)) n = MIN;
    n = Math.min(MAX, Math.max(MIN, n));
    state.people = n;
    if (document.activeElement !== people || fromRange) people.value = n;
    range.value = Math.min(300, n);
    pErr.textContent = '';
    render();
  }

  $$('.opt').forEach(o => o.addEventListener('click', () => { state.set = +o.dataset.set; render(); }));
  $('.counter .minus').addEventListener('click', () => setPeople(state.people - 5, true));
  $('.counter .plus').addEventListener('click', () => setPeople(state.people + 5, true));
  range.addEventListener('input', () => setPeople(range.value, true));
  people.addEventListener('input', () => {
    const n = parseInt(people.value, 10);
    if (!isNaN(n) && n < MIN) { pErr.textContent = `Хамгийн багадаа ${MIN} хүн.`; return; }
    setPeople(people.value);
  });
  people.addEventListener('blur', () => setPeople(people.value, true));

  // Steps
  const stepper = $$('#stepper li');
  function goStep(n) {
    state.step = Math.max(state.step, n);
    ['#s2', '#s3'].forEach((id, i) => {
      const unlocked = state.step >= i + 2;
      $(id).classList.toggle('locked', !unlocked);
      $(id).setAttribute('aria-disabled', !unlocked);
    });
    stepper.forEach(li => {
      const s = +li.dataset.s;
      li.classList.toggle('on', s === n);
      li.classList.toggle('done', s < n);
    });
    const target = $('#s' + n);
    go(target, 'start');
  }

  const nextBtn = $('#next');
  nextBtn.addEventListener('click', () => {
    if (state.step === 1) goStep(2);
    else if (state.step === 2) {
      if (!$('#paid').checked) { $('#paid').focus(); go($('#s2'), 'center'); return; }
      goStep(3);
    } else goStep(3);
  });
  $('#paid').addEventListener('change', e => {
    if (e.target.checked) { goStep(3); nextBtn.textContent = 'Мэдээллээ бөглөх ↓'; }
  });
  const obsNext = () => { if (state.step === 2) nextBtn.textContent = 'Төлбөрөө шилжүүлэх ↓'; };
  nextBtn.addEventListener('click', obsNext);

  // Copy buttons
  $$('.copy').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); } catch (_) {}
    b.textContent = 'Хуулсан'; b.classList.add('ok');
    setTimeout(() => { b.textContent = 'Хуулах'; b.classList.remove('ok'); }, 1500);
  }));

  // Tables toggle
  $$('.toggle button').forEach(b => b.addEventListener('click', () => {
    state.tables = b.dataset.tables;
    $$('.toggle button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
  }));

  // Date: earliest = now + 48h
  const fDate = $('#fDate'), fTime = $('#fTime');
  const earliest = () => new Date(Date.now() + 48 * 3600 * 1000);
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  fDate.min = ymd(earliest());

  // Submit
  const form = $('#orderForm'), fErr = $('#formErr');
  form.addEventListener('submit', e => {
    e.preventDefault();
    let bad = [];
    form.querySelectorAll('[required]').forEach(el => {
      const ok = el.value.trim() !== '';
      el.closest('.f').classList.toggle('bad', !ok);
      if (!ok) bad.push(el);
    });
    const phone = $('#fPhone');
    if (phone.value && phone.value.replace(/\D/g, '').length < 8) { phone.closest('.f').classList.add('bad'); bad.push(phone); }
    if (fDate.value && fTime.value) {
      const when = new Date(`${fDate.value}T${fTime.value}`);
      if (when < earliest()) {
        fDate.closest('.f').classList.add('bad');
        fErr.textContent = 'Арга хэмжээ одооноос дор хаяж 48 цагийн дараа байх ёстой.';
        bad.push(fDate);
      }
    }
    if (bad.length) {
      if (!fErr.textContent) fErr.textContent = 'Улаанаар тэмдэглэсэн талбаруудыг бөглөнө үү.';
      bad[0].focus();
      return;
    }
    fErr.textContent = '';
    const s = SETS[state.set];
    const total = s.price * state.people;
    const order = {
      set: s.name, people: state.people, total, deposit: total / 2,
      name: $('#fName').value.trim(), phone: phone.value.trim(),
      date: fDate.value, time: fTime.value, location: $('#fLoc').value.trim(),
      type: $('#fType').value, tables: state.tables, note: $('#fNote').value.trim(),
      createdAt: new Date().toISOString(),
    };
    try { localStorage.setItem('ichiban:lastOrder', JSON.stringify(order)); } catch (_) {}
    $('#doneSum').textContent = `${order.set} · ${order.people} хүн · ${order.date} ${order.time} · Нийт ${fmt(total)}`;
    ['#s1', '#s2', '#s3'].forEach(id => $(id).hidden = true);
    $('#done').hidden = false;
    nextBtn.hidden = true;
    stepper.forEach(li => { li.classList.remove('on'); li.classList.add('done'); });
    go($('#done'), 'start');
  });
  form.addEventListener('input', e => { const f = e.target.closest('.f'); if (f) f.classList.remove('bad'); fErr.textContent = ''; });

  render();
})();
