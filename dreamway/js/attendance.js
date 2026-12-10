// Багш/админ: ангийн ирц бүртгэх, тайлан харах
const DW = window.DW;
const $ = s => document.querySelector(s);
const user = await DW.requireUser();
$('#loading').classList.add('hidden');
const role = await DW.myRole();
if (role !== 'teacher' && !DW.isAdmin) { $('#deny').classList.remove('hidden'); }
else { await init(); }

async function init() {
  $('#app').classList.remove('hidden');
  if (!DW.isAdmin) $('#admLink').classList.add('hidden');
  const CL = (DW.isAdmin ? await DW.listClasses() : await DW.myClasses(user.uid)).filter(c => c.status !== 'done' || DW.isAdmin);
  if (!CL.length) { $('#none').classList.remove('hidden'); return; }
  $('#main').classList.remove('hidden');
  let cur = CL.find(c => c.id === new URLSearchParams(location.search).get('c')) || CL[0];
  let REC = [], marks = {};
  const key = (d, u) => d + '|' + u;
  const names = c => c.roster || {};
  const studs = c => (c.students || []).map(id => ({ uid: id, name: names(c)[id] || 'Сурагч' })).sort((a, b) => a.name.localeCompare(b.name, 'mn'));

  const drawCls = () => {
    $('#cls').innerHTML = CL.map(c => `<button class="${c.id === cur.id ? 'on' : ''}" data-c="${DW.esc(c.id)}">${DW.esc(c.name)}<small>${DW.esc((DW.courses[c.course] || {}).name || '')}</small></button>`).join('');
    $('#info').innerHTML = `<span>📅 ${(cur.days || []).map(d => DW.DAYS[d - 1]).join(', ')}${cur.time ? ' · ' + DW.esc(cur.time) : ''}</span><span>👥 ${(cur.students || []).length} сурагч</span>${cur.teacherName ? `<span>👤 ${DW.esc(cur.teacherName)}</span>` : ''}${cur.room ? `<span>📍 ${DW.esc(cur.room)}</span>` : ''}`;
  };
  async function loadClass() {
    drawCls(); REC = await DW.classAttendance(cur.id);
    const lds = DW.lessonDates(cur, DW.today());
    const dt = $('#date'); dt.min = cur.start || ''; dt.max = DW.today();
    dt.value = lds.length ? lds[lds.length - 1] : DW.today();
    drawDate(); drawReport();
  }
  function drawPills() {
    const lds = DW.lessonDates(cur, DW.today()).slice(-8).reverse();
    const done = new Set(REC.map(r => r.date));
    $('#dpills').innerHTML = lds.map(d => `<button type="button" class="dpill ${d === $('#date').value ? 'on' : ''}" data-d="${d}">${d.slice(5).replace('-', '/')}${done.has(d) ? ' ✓' : ''}</button>`).join('');
  }
  function drawDate() {
    const d = $('#date').value; drawPills();
    $('#notLes').classList.toggle('hidden', !d || DW.lessonDates({ ...cur, end: '' }, d).includes(d) && (!cur.end || d <= cur.end));
    marks = {}; REC.filter(r => r.date === d).forEach(r => { marks[r.uid] = r.status; });
    drawRoster();
  }
  function drawRoster() {
    const S = studs(cur);
    $('#roster').innerHTML = S.length ? S.map((s, i) => `<div class="arow" data-u="${DW.esc(s.uid)}"><span class="arow__n"><i>${i + 1}</i>${DW.esc(s.name)}</span><div class="seg" role="group" aria-label="${DW.esc(s.name)}">${Object.entries(DW.ATT).map(([k, v]) => `<button type="button" data-s="${k}" class="s-${k} ${marks[s.uid] === k ? 'on' : ''}" aria-pressed="${marks[s.uid] === k}">${v}</button>`).join('')}</div></div>`).join('') : '<p class="muted" style="margin:12px 0">Энэ ангид сурагч нэмээгүй байна.</p>';
    const n = S.filter(s => marks[s.uid]).length;
    $('#sum').textContent = S.length ? `${n} / ${S.length} сурагчийн ирц тэмдэглэгдсэн` : '';
  }
  function drawReport() {
    const S = studs(cur), lds = DW.lessonDates(cur, DW.today());
    const rows = S.map(s => { const r = REC.filter(x => x.uid === s.uid); const c = k => r.filter(x => x.status === k).length; return { name: s.name, p: c('p'), l: c('l'), e: c('e'), a: c('a'), n: r.length, pct: DW.attPct(r) }; });
    $('#repT').innerHTML = `<thead><tr><th>Сурагч</th><th>Ирсэн</th><th>Хоцорсон</th><th>Чөлөөтэй</th><th>Тасалсан</th><th>Ирц</th></tr></thead><tbody>${rows.map(r => `<tr><td data-l="Сурагч"><b>${DW.esc(r.name)}</b></td><td data-l="Ирсэн">${r.p}</td><td data-l="Хоцорсон">${r.l}</td><td data-l="Чөлөөтэй">${r.e}</td><td data-l="Тасалсан">${r.a}</td><td data-l="Ирц"><b class="${r.pct !== null && r.pct < 70 ? 'lowp' : ''}">${r.pct === null ? '—' : r.pct + '%'}</b></td></tr>`).join('') || '<tr><td colspan="6">Сурагч алга</td></tr>'}</tbody><caption class="muted" style="caption-side:bottom;padding-top:10px;text-align:left;font-size:13.5px">Нийт ${lds.length} хичээл болсон · ${new Set(REC.map(r => r.date)).size} өдрийн ирц бүртгэгдсэн</caption>`;
    cur._rows = rows;
  }

  $('#cls').onclick = async e => { const b = e.target.closest('[data-c]'); if (!b) return; cur = CL.find(c => c.id === b.dataset.c); history.replaceState(null, '', '?c=' + cur.id); await loadClass(); };
  $('#dpills').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; $('#date').value = b.dataset.d; drawDate(); };
  $('#date').onchange = drawDate;
  $('#roster').onclick = e => {
    const b = e.target.closest('[data-s]'), row = e.target.closest('[data-u]'); if (!b || !row) return;
    marks[row.dataset.u] = b.dataset.s; drawRoster();
  };
  $('#allP').onclick = () => { studs(cur).forEach(s => { marks[s.uid] = 'p'; }); drawRoster(); };
  $('#save').onclick = async () => {
    const msg = $('#msg'), d = $('#date').value, S = studs(cur);
    const show = (t, ok) => { msg.textContent = t; msg.style.color = ok ? 'var(--success)' : ''; msg.classList.remove('hidden'); };
    if (!d) return show('Өдрөө сонгоно уу');
    if (d > DW.today()) return show('Ирээдүйн өдрийн ирц бүртгэх боломжгүй');
    if (!S.length) return show('Ангид сурагч алга');
    const miss = S.filter(s => !marks[s.uid]).length;
    if (miss) return show(`${miss} сурагчийн ирц тэмдэглээгүй байна`);
    const btn = $('#save'); btn.disabled = true;
    try {
      await DW.saveAttendance(cur.id, d, Object.fromEntries(S.map(s => [s.uid, marks[s.uid]])));
      REC = await DW.classAttendance(cur.id); show('Ирц хадгаллаа ✓', true); drawPills(); drawReport();
    } catch (err) { show(DW.friendly(err)); }
    btn.disabled = false;
  };
  $('#tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b)); $('#t-mark').classList.toggle('hidden', b.dataset.t !== 'mark'); $('#t-rep').classList.toggle('hidden', b.dataset.t !== 'rep'); };
  $('#csv').onclick = () => {
    const q = v => '"' + String(v).replace(/"/g, '""') + '"';
    const S = studs(cur), dates = [...new Set(REC.map(r => r.date))].sort();
    const rows = [['Сурагч', ...dates, 'Ирсэн', 'Хоцорсон', 'Чөлөөтэй', 'Тасалсан', 'Ирц %']];
    S.forEach(s => { const r = REC.filter(x => x.uid === s.uid), m = Object.fromEntries(r.map(x => [x.date, x.status]));
      const c = k => r.filter(x => x.status === k).length; rows.push([s.name, ...dates.map(d => DW.ATT[m[d]] || ''), c('p'), c('l'), c('e'), c('a'), DW.attPct(r) ?? '']); });
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = 'irts-' + cur.name.replace(/[^\p{L}\p{N}]+/gu, '-') + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  await loadClass();
}
