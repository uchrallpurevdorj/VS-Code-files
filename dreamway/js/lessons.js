// Видео хичээл: төлбөр төлөгдсөн сургалтын YouTube хичээлүүд, бүлгээр, явцтай
const DW = window.DW;
const $ = s => document.querySelector(s);
const user = await DW.requireUser();

let L = [], DONE = new Set(), courses = [];
const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>';
const PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';

try {
  const teacher = !DW.isAdmin && await DW.isTeacher(user.uid);
  courses = DW.isAdmin || teacher ? Object.keys(DW.courses) : await DW.myAccess(user.uid);
  [L, DONE] = await Promise.all([
    courses.length ? DW.listLessons(DW.isAdmin, courses) : [],
    DW.myProgress(user.uid).then(a => new Set(a)).catch(() => new Set()),
  ]);
  L = DW.sortLessons(L.filter(l => DW.isAdmin || l.published));
} catch (e) {
  $('#loading').classList.add('hidden');
  $('#list').classList.remove('hidden');
  $('#list').innerHTML = `<div class="alert">${DW.esc(DW.friendly(e))}</div>`;
  throw e;
}
$('#loading').classList.add('hidden');

// Бүлгээр бүлэглэнэ (бүлгийн дараалал = эхний хичээлийнх)
function chapters() {
  const m = new Map();
  L.forEach(l => { const k = l.chapter || 'Хичээлүүд'; if (!m.has(k)) m.set(k, []); m.get(k).push(l); });
  return [...m.entries()];
}
const pct = () => L.length ? Math.round(L.filter(l => DONE.has(l.id)).length / L.length * 100) : 0;

function drawList() {
  document.title = 'Миний хичээл — Мөрөөдлийн жим';
  $('.page-hero').classList.remove('hidden'); $('#view').classList.add('hidden'); const box = $('#list'); box.classList.remove('hidden');
  if (!courses.length) {
    box.innerHTML = `<div class="panel empty lock">
      <div class="lock__ic"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>
      <b>Видео хичээл одоохондоо хаалттай</b>
      <p class="muted">Сургалтад бүртгүүлж төлбөрөө төлсний дараа тухайн сургалтын бүх хичээл энд нээгдэнэ.</p>
      <div class="lock__btns"><a class="btn btn--accent" href="../enroll/">Сургалтад бүртгүүлэх</a><a class="btn btn--line" href="../account/">Миний бүртгэл</a></div></div>`;
    return;
  }
  if (!L.length) {
    box.innerHTML = `<div class="panel empty"><b>Хичээл удахгүй нэмэгдэнэ</b><p class="muted">Багш хичээлээ байршуулмагц энд харагдана.${DW.isAdmin ? ' <a href="../admin/#lSec">Админ самбараас хичээл нэмэх →</a>' : ''}</p></div>`;
    return;
  }
  const done = L.filter(l => DONE.has(l.id)).length, next = L.find(l => !DONE.has(l.id)) || L[0];
  let n = 0;
  box.innerHTML = `
    ${DW.isAdmin ? '<div class="alert alert--ok" style="margin-bottom:18px">Админ харагдац: ноорог болон бүх сургалтын хичээл харагдаж байна.</div>' : ''}
    <div class="lprog panel">
      <div><small class="muted">Таны явц</small><b>${done} / ${L.length} хичээл</b></div>
      <div class="lprog__bar"><i style="width:${pct()}%"></i></div>
      <a class="btn btn--accent" href="?id=${encodeURIComponent(next.id)}">${done ? 'Үргэлжлүүлэх' : 'Эхлэх'} ${PLAY}</a>
    </div>
    ${chapters().map(([name, ls]) => `<section class="lchap panel">
      <header><h3>${DW.esc(name)}</h3><span class="muted">${ls.filter(l => DONE.has(l.id)).length}/${ls.length}</span></header>
      ${ls.map(l => { n++; const d = DONE.has(l.id); return `<a class="lrow${d ? ' is-done' : ''}" href="?id=${encodeURIComponent(l.id)}">
        <span class="lrow__n">${d ? CHECK : n}</span>
        <img src="https://i.ytimg.com/vi/${DW.esc(l.videoId)}/mqdefault.jpg" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
        <span class="lrow__t"><b>${DW.esc(l.title)}</b>${l.pdfUrl ? '<small class="muted">PDF материалтай</small>' : ''}${l.published ? '' : '<small class="muted">Ноорог</small>'}</span>
        <span class="lrow__go">${PLAY}</span></a>`; }).join('')}
    </section>`).join('')}`;
}

function drawLesson(l) {
  document.title = l.title + ' — Мөрөөдлийн жим';
  $('#list').classList.add('hidden'); $('.page-hero').classList.add('hidden');
  const i = L.indexOf(l), prev = L[i - 1], next = L[i + 1], d = DONE.has(l.id);
  const v = $('#view'); v.classList.remove('hidden');
  v.innerHTML = `<a class="link back" href="./">← Бүх хичээл</a>
    <div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${DW.esc(l.videoId)}?rel=0&modestbranding=1&playsinline=1" title="${DW.esc(l.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>
    <div class="lview__h">
      <div><small class="eyebrow">${DW.esc(l.chapter || 'Хичээл')} · ${i + 1}/${L.length}</small><h1>${DW.esc(l.title)}</h1></div>
      <button class="btn ${d ? 'btn--ok' : 'btn--line'}" id="mark">${d ? CHECK + ' Үзсэн' : 'Үзсэн гэж тэмдэглэх'}</button>
    </div>
    ${l.body ? `<div class="prose">${DW.render(l.body)}</div>` : ''}
    ${l.pdfUrl ? `<a class="lpdf panel" href="${DW.esc(l.pdfUrl)}" target="_blank" rel="noopener"><span class="pc__ic c-pdf">PDF</span><span><b>Хичээлийн материал</b><small class="muted">Нээх / татах</small></span></a>` : ''}
    <nav class="lnav">
      ${prev ? `<a class="lnav__a" href="?id=${encodeURIComponent(prev.id)}"><small>← Өмнөх</small><b>${DW.esc(prev.title)}</b></a>` : '<span></span>'}
      ${next ? `<a class="lnav__a lnav__a--next" href="?id=${encodeURIComponent(next.id)}"><small>Дараах →</small><b>${DW.esc(next.title)}</b></a>` : '<a class="lnav__a lnav__a--next" href="../test/"><small>Бүх хичээл дууссан 🎉</small><b>Тест өгч шалгах →</b></a>'}
    </nav>`;
  $('#mark').onclick = async () => {
    const b = $('#mark'), on = !DONE.has(l.id); b.disabled = true;
    try {
      await DW.setProgress(user.uid, l.id, on);
      on ? DONE.add(l.id) : DONE.delete(l.id);
      b.className = 'btn ' + (on ? 'btn--ok' : 'btn--line'); b.innerHTML = on ? CHECK + ' Үзсэн' : 'Үзсэн гэж тэмдэглэх';
    } catch (e) { alert(DW.friendly(e)); }
    b.disabled = false;
  };
  scrollTo(0, 0);
}

function route() {
  const id = new URLSearchParams(location.search).get('id');
  const l = id && L.find(x => x.id === id);
  if (l) drawLesson(l);
  else { if (id) history.replaceState(null, '', './'); drawList(); }
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="?id="], a[href="./"]');
  if (!a || !$('#les').contains(a) || e.metaKey || e.ctrlKey) return;
  e.preventDefault(); history.pushState(null, '', a.getAttribute('href')); route();
});
addEventListener('popstate', route);
route();
