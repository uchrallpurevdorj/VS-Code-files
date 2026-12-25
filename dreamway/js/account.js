import { renderPay } from './pay.js?v=5';
const DW = window.DW;
const $ = s => document.querySelector(s);
const user = await DW.requireUser();
let PROF = {}, ENR = [], TESTS = [], LES = null, SCH = null, RANK = null;
const KR = { basic: '가나다', intensive: '시험', online: '온라인' };

async function loadProfile() {
  const p = (await DW.getProfile(user.uid)) || {};
  const name = p.name || user.name || '';
  $('#hello').textContent = name ? `Сайн байна уу, ${name.split(' ').pop()}!` : 'Сайн байна уу!';
  $('#pName').textContent = name || 'Нэргүй';
  $('#pEmail').textContent = user.email;
  $('#av').textContent = DW.initials({ name, email: user.email });
  $('#name').value = name; $('#phone').value = p.phone || '';
  PROF = { ...p, name };
  $('#pInfo').innerHTML = [['Имэйл', user.email], ['Утас', p.phone || 'Оруулаагүй'], ['Бүртгүүлсэн', p.createdAt ? DW.date(p.createdAt) : '—']].map(r => `<div><dt>${DW.esc(r[0])}</dt><dd>${DW.esc(r[1])}</dd></div>`).join('');
}

async function loadEnrollments() {
  const list = ENR = await DW.myEnrollments(user.uid);
  const box = $('#enl');
  const paid = list.filter(e => e.status === 'paid'), owe = list.reduce((a, e) => a + DW.balance(e), 0);
  $('#paySum').innerHTML = [['Төлсөн', DW.money(list.reduce((a, e) => a + DW.paidAmt(e), 0)), 'ok'], ['Төлөх үлдэгдэл', DW.money(owe), owe ? 'red' : ''], ['Бүртгэл', list.length + ' (' + paid.length + ' суудалтай)', '']]
    .map(r => `<div class="stile ${r[2]}"><small>${r[0]}</small><b>${r[1]}</b></div>`).join('');
  // Эрхийн хугацааны мэдэгдэл
  const notes = list.filter(e => e.status === 'paid' && !e.next).map(e => {
    const dl = DW.daysLeft(e); if (dl == null) return '';
    const rest = DW.balance(e), lbl = DW.esc(e.courseName);
    const act = rest > 0 ? `Үлдэгдэл <b>${DW.money(rest)}</b>-ийг төлвөл эрх үргэлжилнэ. <a href="#" data-payid="${DW.esc(e.id)}">Одоо төлөх →</a>` : `<a href="../enroll/?course=${DW.esc(e.course)}">Сунгах →</a>`;
    if (dl <= 0) return `<div class="alert" style="margin-bottom:12px">⛔ «${lbl}» сургалтын эрх <b>дууссан</b> (видео хичээл, Community түр хаагдсан). ${act}</div>`;
    if (dl <= 7) return `<div class="alert" style="margin-bottom:12px;background:#FFF6E0;color:#6B4A00;border-color:#F0D58A">⏰ «${lbl}» сургалтын эрх <b>${dl} өдрийн дараа</b> дуусна. ${act}</div>`;
    return '';
  }).join('');
  $('#expNote').innerHTML = notes; $('#homeNote').innerHTML = notes;
  document.querySelectorAll('#expNote [data-payid], #homeNote [data-payid]').forEach(a => a.onclick = ev => { ev.preventDefault(); openPay(list.find(x => x.id === a.dataset.payid)); });
  if (!list.length) { box.innerHTML = '<div class="empty">Одоогоор сургалтад бүртгүүлээгүй байна.<br><a class="btn btn--accent" href="../enroll/">Сургалт сонгох →</a></div>'; return; }
  box.innerHTML = list.map(e => `
    <div class="en">
      <span class="en__ic c-${DW.esc(e.course)} kr">${KR[e.course] || '한'}</span>
      <div><b>${DW.esc(e.courseName)}${e.months ? ` · ${e.months} сар` : ''}</b><small>${DW.accessUntil(e) ? `<b style="display:inline;font-size:inherit;color:${DW.daysLeft(e) <= 0 ? 'var(--accent)' : 'var(--success)'}">Эрх ${DW.date(DW.accessUntil(e))} хүртэл${DW.daysLeft(e) > 0 ? ` (${DW.daysLeft(e)} өдөр)` : ' · дууссан'}</b> · ` : ''}${e.from > Date.now() ? `эхлэх ${DW.date(e.from)} · ` : ''}${DW.esc(e.time)} · код <b style="display:inline;font-size:inherit;color:var(--primary)">${DW.esc(e.id)}</b> · ${DW.date(e.createdAt)}${e.status === 'paid' && e.paidAt ? ` · төлсөн ${DW.date(e.paidAt)}${e.paidBy === 'qpay' ? ' (QPay)' : e.paidBy === 'admin' ? ' (админ баталгаажуулсан)' : ''}` : ''}</small></div>
      <div class="en__r">
        ${DW.balance(e) <= 0 && e.status === 'paid' ? `<span class="badge badge--success">Бүгд төлөгдсөн ✓</span><small>${DW.money(e.price)}</small>`
          : e.status === 'paid' ? `<span class="badge badge--success">Суудал баталгаажсан ✓</span><small>${DW.money(DW.paidAmt(e))} / ${DW.money(e.price)}</small><div class="pbar"><i style="width:${Math.round(DW.paidAmt(e) / e.price * 100)}%"></i></div>${e.cashAmt ? `<small style="color:var(--accent);font-weight:800">💵 Бэлэн хүсэлт · ${DW.money(e.cashAmt)} · хүлээгдэж байна</small>` : ''}<button class="sbtn sbtn--ok" data-pay="${DW.esc(e.id)}">Үлдэгдэл төлөх · ${DW.money(DW.balance(e))}</button>`
          : `<span class="badge badge--accent">Төлөгдөөгүй</span>${e.cashAmt ? `<small style="color:var(--accent);font-weight:800">💵 Бэлэн хүсэлт · ${DW.money(e.cashAmt)} · хүлээгдэж байна</small>` : ''}<button class="sbtn sbtn--ok" data-pay="${DW.esc(e.id)}">Төлөх · ${DW.money(e.price)}</button>`}
        ${e.status === 'paid' && !e.next && DW.accessUntil(e) && DW.courses[e.course] && !DW.courses[e.course].hidden ? `<a class="sbtn" href="../enroll/?course=${DW.esc(e.course)}">Сунгах</a>` : ''}
      </div>
    </div>`).join('');
  box.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => openPay(list.find(x => x.id === b.dataset.pay)));
}

let stopPay = null;
function openPay(en) {
  stopPay && stopPay();
  $('#paySec').classList.remove('hidden');
  stopPay = renderPay($('#payBox'), en, async info => {
    $('#payBox').innerHTML = '<div class="alert alert--ok" style="margin:0">Төлбөр орлоо! ' + DW.esc(en.id) + ' бүртгэл баталгаажлаа ✓' + (info && info.balance > 0 ? ' Үлдэгдэл ' + DW.money(info.balance) + '.' : '') + '</div>';
    await loadEnrollments(); await safe(loadLessons); await safe(loadSchedule); drawHome();
  });
  showTab('pay'); $('#paySec').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
$('#payClose').onclick = () => { stopPay && stopPay(); $('#paySec').classList.add('hidden'); };

const MODE = { eps: 'EPS жишиг шалгалт', practice: 'Дасгал тест' };
const pctOf = x => x.total ? x.score / x.total : 0;
function reviewHtml(x) {
  if (!x.qs || !x.qs.length) return '<p class="muted" style="margin:14px 18px 18px;font-size:14px">Энэ шалгалтын асуулт тус бүрийн хариулт хадгалагдаагүй байна (шинэ шалгалтаас эхлэн хадгалагдана).</p>';
  const sec = k => { const q = x.qs.filter(z => z.s === k); return [q.filter(z => z.y === z.a).length, q.length]; };
  const [r1, r2] = sec('reading'), [l1, l2] = sec('listening');
  const head = (x.mode === 'eps' ? `<div class="rvs"><span>Уншлага <b>${r1}/${r2}</b></span><span>Сонсгол <b>${l1}/${l2}</b></span><span>Оноо <b>${Math.round(pctOf(x) * 200)}/200</b></span></div>` : '');
  return head + '<div class="rvl">' + x.qs.map((q, i) => {
    const ok = q.y === q.a, kr = /[\u3131-\u318E\uAC00-\uD7A3]/.test((q.o || []).join(''));
    const title = q.b ? `<b class="kr">${q.s === 'listening' ? '🎧 ' : ''}${DW.esc(q.b)}</b>` : `<b>${DW.esc(q.p)}</b>`;
    return `<div class="rv-i ${ok ? 'rv-ok' : 'rv-no'}"><span class="tick" style="background:${ok ? 'var(--success)' : 'var(--accent)'}">${ok ? '✓' : '✕'}</span><span>${i + 1}. ${title}${q.b && q.p ? ` <span class="muted">· ${DW.esc(q.p)}</span>` : ''}<br>`
      + `<span class="muted">Зөв: </span><b class="${kr ? 'kr' : ''}">${DW.esc((q.o || [])[q.a] ?? '')}</b>`
      + (!ok ? `<br><span class="muted">Таны хариулт: ${q.y >= 0 ? `<span class="${kr ? 'kr' : ''}">${DW.esc(q.o[q.y])}</span>` : 'хариулаагүй'}</span>` : '')
      + (q.e ? `<br><span class="muted">💡 ${DW.esc(q.e)}</span>` : '') + '</span></div>';
  }).join('') + '</div>';
}
async function loadTests() {
  const t = TESTS = await DW.myTests(user.uid);
  const box = $('#tests');
  if (!t.length) { box.innerHTML = '<div class="empty">Тест өгөөгүй байна. Дасгал эсвэл EPS жишиг тест өгч оноогоо хадгалаарай.<br><a class="btn" href="../test/">Тест өгөх →</a></div>'; return; }
  const last = t.slice(0, 10).reverse();
  const best = Math.max(...t.map(pctOf)), avg = t.reduce((s, x) => s + pctOf(x), 0) / t.length;
  const eps = t.filter(x => x.mode === 'eps'), bestEps = eps.length ? Math.round(Math.max(...eps.map(pctOf)) * 200) : null;
  box.innerHTML = `
    <div class="srow"><div class="stile"><small>Нийт шалгалт</small><b>${t.length}</b></div><div class="stile ok"><small>Хамгийн өндөр</small><b>${Math.round(best * 100)}%</b></div><div class="stile"><small>Дундаж</small><b>${Math.round(avg * 100)}%</b></div><div class="stile"><small>EPS жишиг (дээд)</small><b>${bestEps === null ? '—' : bestEps + '/200'}</b></div></div>
    <div class="bars">${last.map(x => `<span class="${pctOf(x) === best ? 'hi' : ''}" style="height:${Math.max(6, pctOf(x) * 100)}%"><i>${x.score}</i></span>`).join('')}</div>
    <p class="muted" style="font-size:14px;margin:0 0 14px">Сүүлийн ${last.length} шалгалтын оноо</p>
    <label class="chk" style="margin-bottom:12px;font-size:14.5px"><input type="checkbox" id="onlyWrong"> Зөвхөн алдсан асуултыг харуулах</label>
    <div class="tdl" id="tdl">${t.map((x, i) => `<details class="tdt"${i === 0 ? ' open' : ''}><summary><span><b>${DW.esc(MODE[x.mode] || 'Дасгал тест')}</b><small>${DW.date(x.createdAt)}</small></span><span class="tdt__sc ${pctOf(x) >= .55 ? 'ok' : 'no'}">${x.score}/${x.total} · ${Math.round(pctOf(x) * 100)}%</span></summary>${reviewHtml(x)}</details>`).join('')}</div>`;
  $('#onlyWrong').onchange = e => $('#tdl').classList.toggle('only-wrong', e.target.checked);
}

$('#phone').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8); });
$('#pform').addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('#name').value.trim(), phone = $('#phone').value;
  const a = name.length >= 2, b = !phone || /^[6-9]\d{7}$/.test(phone);
  $('#f-name').classList.toggle('err', !a); $('#f-phone').classList.toggle('err', !b);
  if (!a || !b) return;
  const btn = $('#psave'); btn.disabled = true;
  try { await DW.saveProfile(user.uid, { name, phone }); btn.textContent = 'Хадгалагдлаа ✓'; await loadProfile(); drawHome(); }
  catch (err) { btn.textContent = DW.friendly(err); }
  setTimeout(() => { btn.disabled = false; btn.textContent = 'Хадгалах'; }, 1800);
});
$('#out').onclick = async () => { if (!confirm('Системээс гарах уу?')) return; await DW.signOut(); location.replace(DW.base()); };


// ---- Цол, чансаа, тэмдэг (үгийн чэллэнж) ----
async function loadRank() {
  let st = null, L = [];
  try { [st, L] = await Promise.all([DW.getVStats(user.uid), DW.listVStats()]); } catch (e) { console.warn('rank', e); }
  const w = st ? st.words : 0, pts = st ? st.points : 0, c = DW.titleOf(w), sk = DW.curStreak(st);
  const pct = c.next ? Math.max(4, Math.round((w - c.t[0]) / (c.next[0] - c.t[0]) * 100)) : 100;
  const board = L.filter(v => v.points > 0), place = st && pts > 0 ? 1 + board.filter(v => v.points > pts).length : 0;
  const wk = DW.weekKey(), wkPts = st && st.wk === wk ? st.wkPts : 0;
  RANK = { c, w, pts, place, total: board.length, has: !!st }; if ($('#srow').children.length) drawHome();
  $('#pRank').classList.remove('hidden');
  $('#pRank').innerHTML = `<span class="rk__ic">${c.t[2]}</span><span class="rk__b"><b>${c.t[1]}</b><small>${w} үг · ${pts} оноо${place ? ' · #' + place : ''}</small><i class="rk__bar"><u style="width:${pct}%"></u></i></span>`;
  $('#rankCard').innerHTML = st ? `
    <div class="rkc__h"><span class="rkc__ic">${c.t[2]}</span><div><small>Миний цол</small><b>${c.t[1]}</b></div>${place ? `<div class="rkc__pl"><small>Чансаа</small><b>#${place}<em> / ${board.length}</em></b></div>` : ''}</div>
    <div class="rk__bar rk__bar--l"><u style="width:${pct}%"></u></div>
    <p class="rkc__n">${c.next ? `«${c.next[1]}» хүртэл <b>${c.next[0] - w}</b> үг үлдсэн` : 'Хамгийн дээд цолтой боллоо! 👑'} · 🔥 ${sk} өдөр · энэ 7 хоногт ${wkPts} оноо</p>
    ${DW.badgeRow(st)}` : `
    <div class="rkc__h"><span class="rkc__ic">🌱</span><div><small>Үгийн чэллэнж</small><b>Цол авч эхлээрэй</b></div></div>
    <p class="rkc__n">Өдөрт 10 үг цээжилж оноо, цол, тэмдэг цуглуул. Эхний чэллэнжээ өнөөдөр хий →</p>${DW.badgeRow(null)}`;
}

async function loadMsgNote() {
  const n = await DW.chatUnread(user.uid).catch(() => 0), el = $('#msgNote');
  if (n) { el.innerHTML = `<span>💬</span><b>${n} шинэ мессеж ирсэн байна</b><em>Унших →</em>`; el.classList.remove('hidden'); }
}
// ---- Хичээлийн мэдээлэл ----
async function loadLessons() {
  const teacher = !DW.isAdmin && await DW.isTeacher(user.uid);
  const courses = DW.isAdmin || teacher ? Object.keys(DW.courses) : await DW.myAccess(user.uid);
  const [all, done] = await Promise.all([courses.length ? DW.listLessons(DW.isAdmin, courses) : [], DW.myProgress(user.uid).then(a => new Set(a)).catch(() => new Set())]);
  const L = all.filter(l => DW.isAdmin || l.published);
  LES = { courses, L, done, teacher };
  const box = $('#lesBox');
  if (!courses.length) { box.innerHTML = '<div class="empty">🔒 Видео хичээл сургалтын төлбөр төлөгдсөний дараа нээгдэнэ.<br><button class="btn btn--accent" data-go="pay">Төлбөрийн хэсэг рүү →</button></div>'; return; }
  const tot = L.length, dn = L.filter(l => done.has(l.id)).length;
  const per = courses.map(k => { const ls = L.filter(l => l.course === k || l.course === 'all'), d = ls.filter(l => done.has(l.id)).length; return { k, n: ls.length, d }; });
  const next = DW.sortLessons(L).find(l => !done.has(l.id));
  box.innerHTML = `
    <div class="srow srow--3"><div class="stile ok"><small>Нээлттэй сургалт</small><b>${courses.length}</b></div><div class="stile"><small>Үзсэн хичээл</small><b>${dn} / ${tot}</b></div><div class="stile"><small>Нийт явц</small><b>${tot ? Math.round(dn / tot * 100) : 0}%</b></div></div>
    ${per.map(x => `<div class="lpg"><div><b>${DW.esc((DW.courses[x.k] || {}).name || x.k)}</b><small>${x.d} / ${x.n} хичээл үзсэн</small></div><div class="lpg__bar"><i style="width:${x.n ? x.d / x.n * 100 : 0}%"></i></div></div>`).join('')}
    ${next ? `<a class="btn btn--accent" href="../lessons/" style="margin-top:14px">Үргэлжлүүлэх: ${DW.esc(next.title)} →</a>` : (tot ? '<div class="alert alert--ok" style="margin-top:14px">Бүх хичээлээ үзсэн байна 🎉</div>' : '<div class="empty" style="margin-top:10px">Хичээл удахгүй нэмэгдэнэ.</div>')}`;
}

// ---- Хуваарь ба ирц ----
async function loadSchedule() {
  const staff = DW.isAdmin || (LES && LES.teacher);
  $('#attLink').classList.toggle('hidden', !staff);
  const CL = DW.isAdmin ? [] : (await DW.myClasses(user.uid)).filter(c => c.status !== 'done');
  const mine = CL.filter(c => (c.students || []).includes(user.uid)), teach = CL.filter(c => c.teacherUid === user.uid);
  const rec = (await DW.myAttendance(user.uid).catch(() => []));
  SCH = { mine, teach, rec };
  const box = $('#schBox');
  if (!mine.length && !teach.length) { box.innerHTML = DW.isAdmin ? '<div class="empty">Админ: ангиудыг <a href="../admin/#kSec">удирдлагын самбараас</a> үүсгэнэ.</div>' : '<div class="empty">Танд ангийн хуваарь оноогдоогүй байна. Сургалтад бүртгүүлж төлбөрөө төлсний дараа админ таныг ангид нэмнэ.</div>'; return; }
  const card = (c, student) => {
    const nx = DW.nextLesson(c), r = rec.filter(x => x.classId === c.id).sort((a, b) => b.date.localeCompare(a.date)), pct = DW.attPct(r);
    const cnt = k => r.filter(x => x.status === k).length;
    return `<div class="kcard"><div class="kcard__h"><div><b>${DW.esc(c.name)}</b><small>${DW.esc((DW.courses[c.course] || {}).name || '')}</small></div>${student && pct !== null ? `<span class="kpct ${pct < 70 ? 'low' : ''}">${pct}%<small>ирц</small></span>` : ''}</div>
      <div class="kwk">${DW.DAYS.map((d, i) => `<span class="${(c.days || []).includes(i + 1) ? 'on' : ''}">${d.slice(0, 2)}</span>`).join('')}</div>
      <ul class="kv"><li><span>Цаг</span><b>${DW.esc(c.time || '—')}</b></li><li><span>Багш</span><b>${DW.esc(c.teacherName || '—')}</b></li>${c.room ? `<li><span>Танхим</span><b>${DW.esc(c.room)}</b></li>` : ''}<li><span>Эхлэх</span><b>${DW.esc(c.start || '—')}${c.end ? ' → ' + DW.esc(c.end) : ''}</b></li><li><span>Дараагийн хичээл</span><b>${nx ? nx + ' (' + DW.DAYS[((new Date(nx + 'T00:00').getDay() || 7) - 1)] + ')' : '—'}</b></li></ul>
      ${student ? `<div class="katt"><span class="b-paid ubadge">Ирсэн ${cnt('p')}</span><span class="b-wait ubadge">Хоцорсон ${cnt('l')}</span><span class="ubadge b-adm">Чөлөөтэй ${cnt('e')}</span><span class="b-unpaid ubadge">Тасалсан ${cnt('a')}</span></div>
      ${r.length ? `<details class="tdt"><summary>Ирцийн түүх (${r.length})</summary><div class="khist">${r.map(x => `<div><span>${DW.esc(x.date)}</span><i class="ubadge ${({ p: 'b-paid', l: 'b-wait', e: 'b-adm', a: 'b-unpaid' })[x.status]}">${DW.ATT[x.status]}</i></div>`).join('')}</div></details>` : '<p class="muted" style="margin:10px 0 0;font-size:14px">Ирц хараахан бүртгэгдээгүй байна.</p>'}` : `<a class="btn btn--accent" href="../attendance/?c=${DW.esc(c.id)}" style="margin-top:12px">Ирц бүртгэх →</a>`}</div>`;
  };
  box.innerHTML = (teach.length ? `<h4 class="kh">Миний заадаг анги</h4><div class="kgrid">${teach.map(c => card(c, false)).join('')}</div>` : '') + (mine.length ? `${teach.length ? '<h4 class="kh">Миний суралцдаг анги</h4>' : ''}<div class="kgrid">${mine.map(c => card(c, true)).join('')}</div>` : '');
}

// ---- Тойм ----
function drawHome() {
  const paid = ENR.filter(e => e.status === 'paid').length, due = ENR.filter(e => e.status !== 'paid' || DW.balance(e) > 0).length;
  const best = TESTS.length ? Math.round(Math.max(...TESTS.map(pctOf)) * 100) : null;
  const dn = LES ? LES.L.filter(l => LES.done.has(l.id)).length : 0, tot = LES ? LES.L.length : 0;
  const tile = (tab, k, v, sub, cls = '') => `<button class="stile stile--a ${cls}" data-go="${tab}"><small>${k}</small><b>${v}</b><span>${sub}</span></button>`;
  const rk = RANK ? `<button class="stile stile--a rk-tile" data-href="../vocab/"><small>Миний цол</small><b>${RANK.c.t[2]} ${RANK.c.t[1]}</b><span>${RANK.has ? `${RANK.w} үг · ${RANK.pts} оноо${RANK.place ? ' · #' + RANK.place + ' / ' + RANK.total : ''}` : 'Чэллэнж хийж эхлээрэй'}</span></button>` : '';
  $('#srow').innerHTML = rk
    + tile('tests', 'Шалгалт', TESTS.length ? TESTS.length + ' удаа' : '—', best === null ? 'Тест өгөөгүй' : `Хамгийн өндөр ${best}%`)
    + tile('pay', 'Төлбөр', ENR.length ? `${paid} / ${ENR.length}` : '—', !ENR.length ? 'Бүртгэлгүй' : due ? `${due} үлдэгдэлтэй` : 'Бүгд төлөгдсөн', due ? 'red' : 'ok')
    + tile('sch', 'Хуваарь', SCH && SCH.mine.length ? SCH.mine.length + ' анги' : '—', SCH && SCH.mine.length ? (() => { const n = SCH.mine.map(DW.nextLesson).filter(Boolean).sort()[0]; return n ? 'Дараагийн хичээл ' + n.slice(5).replace('-', '/') : 'Хуваарьтай'; })() : 'Анги оноогдоогүй')
    + tile('les', 'Хичээл', LES && LES.courses.length ? `${dn} / ${tot}` : '🔒', LES && LES.courses.length ? 'Үзсэн хичээл' : 'Төлбөрийн дараа нээгдэнэ')
    + tile('profile', 'Хувийн мэдээлэл', PROF.phone ? '✓' : '!', PROF.phone ? 'Бөглөсөн' : 'Утсаа оруулаарай', PROF.phone ? 'ok' : 'red');
  const role = DW.isAdmin ? ['Админ', 'b-adm'] : LES && LES.teacher ? ['Багш', 'b-teach'] : paid ? ['Сурагч', 'b-paid'] : null;
  const r = $('#pRole'); if (role) { r.textContent = role[0]; r.className = 'ubadge ' + role[1]; } else r.classList.add('hidden');
  $('#admCard').classList.toggle('hidden', !DW.isAdmin);
}

// ---- Табууд ----
const TABS = ['home', 'tests', 'profile', 'pay', 'sch', 'les'];
function showTab(t, push) {
  if (!TABS.includes(t)) t = 'home';
  TABS.forEach(k => $('#tab-' + k).classList.toggle('hidden', k !== t));
  document.querySelectorAll('#anav button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  if (push) history.replaceState(null, '', t === 'home' ? location.pathname + location.search : '#' + t);
}
document.addEventListener('click', e => { const h = e.target.closest('[data-href]'); if (h) { location.href = h.dataset.href; return; } const b = e.target.closest('[data-tab],[data-go]'); if (!b) return; showTab(b.dataset.tab || b.dataset.go, true); scrollTo({ top: 0, behavior: 'smooth' }); });
addEventListener('hashchange', () => showTab(location.hash.slice(1)));

const safe = (f, el) => f().catch(e => { console.error(e); if (el) $(el).innerHTML = `<div class="alert">${DW.esc(DW.friendly(e))}</div>`; });
showTab(location.hash.slice(1));
await Promise.all([safe(loadProfile), safe(loadEnrollments, '#enl'), safe(loadTests, '#tests'), safe(loadLessons, '#lesBox'), safe(loadRank), safe(loadMsgNote)]);
await safe(loadSchedule, '#schBox');
drawHome();
const pay = new URLSearchParams(location.search).get('pay');
if (pay) { const en = ENR.find(x => x.id === pay && x.status !== 'paid'); en && openPay(en); }
// Админ төлбөр баталгаажуулах, бүртгэл засах үед хуудас өөрөө шинэчлэгдэнэ
const fresh = async () => { await safe(loadEnrollments); await safe(loadLessons); await safe(loadSchedule); drawHome(); };
DW.watch('enroll', fresh, user.uid);
DW.watch('courses', fresh);
