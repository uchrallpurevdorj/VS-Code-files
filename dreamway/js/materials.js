const DW = window.DW;
const $ = s => document.querySelector(s);
const user0 = await DW.requireUser();
const CAT_IC = { lesson: '가', exam: '✓', pdf: 'PDF', news: '★', video: '▶' };
const CATS = { ...DW.CATS, video: 'Видео хичээл' };
let POSTS = [], cat = '';

const card = p => `<a class="pc${p.href ? ' pc--ext' : ''}" href="${p.href || '?id=' + encodeURIComponent(p.id)}" data-id="${DW.esc(p.id)}">
  <span class="pc__ic c-${DW.esc(p.category)}">${CAT_IC[p.category] || '•'}</span>
  <span class="pc__b"><small>${DW.esc(CATS[p.category] || 'Бусад')} · ${DW.date(p.createdAt)}</small>
  <b>${DW.esc(p.title)}</b><span class="muted">${DW.esc(p.summary || '')}</span>
  ${p.pdfUrl ? '<em class="badge badge--accent">PDF файлтай</em>' : ''}</span></a>`;

function drawList() {
  const q = $('#q').value.trim().toLowerCase();
  const l = POSTS.filter(p => (!cat || p.category === cat) && (!q || (p.title + ' ' + (p.summary || '') + ' ' + (p.body || '')).toLowerCase().includes(q)));
  $('#posts').innerHTML = l.map(card).join('') || '<div class="empty panel"><b>Материал олдсонгүй</b><p class="muted">Өөр ангилал сонгох эсвэл хайлтаа өөрчилнө үү.</p></div>';
  $('#cats').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.c === cat));
}

function drawPost(p) {
  document.title = p.title + ' — Мөрөөдлийн жим';
  const emb = DW.embedUrl(p.pdfUrl);
  $('#post').innerHTML = `<a class="link back" href="./">← Бүх материал</a>
    <header><small class="eyebrow">${DW.esc(CATS[p.category] || '')}</small><h1>${DW.esc(p.title)}</h1>
    <p class="muted">${DW.date(p.createdAt)}</p></header>
    <div class="prose">${DW.render(p.body)}</div>
    ${p.pdfUrl && /youtu/.test(p.pdfUrl) && DW.ytId(p.pdfUrl) ? `<div class="video emb"><iframe src="${DW.esc(emb)}" title="${DW.esc(p.title)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>` : p.pdfUrl ? `<div class="pdf panel">
      <div class="pdf__h"><span class="pc__ic c-pdf">PDF</span><b>Хавсралт файл</b>
      <a class="btn btn--accent" href="${DW.esc(p.pdfUrl)}" target="_blank" rel="noopener">Нээх / Татах</a></div>
      <iframe src="${DW.esc(emb)}" title="${DW.esc(p.title)}" loading="lazy"></iframe></div>` : ''}`;
  $('#post').classList.remove('hidden'); $('#list').classList.add('hidden');
  window.scrollTo(0, 0);
}

function route() {
  const id = new URLSearchParams(location.search).get('id');
  if (!id) { document.title = 'Материал — Мөрөөдлийн жим'; $('#post').classList.add('hidden'); $('#list').classList.remove('hidden'); drawList(); return; }
  const p = POSTS.find(x => x.id === id);
  if (p) drawPost(p);
  else {
    const none = () => { $('#post').innerHTML = '<div class="panel empty"><b>Материал олдсонгүй</b><p class="muted">Устгагдсан эсвэл нийтлэгдээгүй байж магадгүй.</p><a class="btn" href="./">Бүх материал</a></div>'; $('#post').classList.remove('hidden'); $('#list').classList.add('hidden'); };
    DW.getPost(id).then(x => x ? drawPost(x) : none()).catch(none);
  }
}

try { POSTS = await DW.listPosts(false); }
catch (e) { $('#posts').innerHTML = `<div class="alert">${DW.esc(DW.friendly(e))}</div>`; }
// Видео хичээлүүд (зөвхөн хандах эрхтэй хэрэглэгчид)
try {
  const u = user0, teacher = !DW.isAdmin && await DW.isTeacher(u.uid);
  const cs = DW.isAdmin || teacher ? Object.keys(DW.courses) : await DW.myAccess(u.uid);
  if (cs.length) {
    const ls = DW.sortLessons((await DW.listLessons(DW.isAdmin, cs)).filter(l => DW.isAdmin || l.published));
    POSTS = [...POSTS, ...ls.map(l => ({ id: 'v_' + l.id, title: l.title, category: 'video', summary: (l.chapter ? l.chapter + ' · ' : '') + 'Видео хичээл', createdAt: l.createdAt, href: '../lessons/?id=' + encodeURIComponent(l.id) }))];
  }
} catch (e) { /* хичээлгүй ч материал ажиллана */ }
$('#cats').innerHTML = [['', 'Бүгд'], ...Object.entries(CATS)].map(([k, v]) => `<button type="button" role="tab" data-c="${k}">${v}</button>`).join('');
$('#cats').onclick = e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.c; drawList(); } };
$('#q').addEventListener('input', drawList);
$('#posts').addEventListener('click', e => { const a = e.target.closest('.pc'); if (!a || a.classList.contains('pc--ext')) return; e.preventDefault(); history.pushState(null, '', a.getAttribute('href')); route(); });
$('#post').addEventListener('click', e => { const a = e.target.closest('.back'); if (!a) return; e.preventDefault(); history.pushState(null, '', './'); route(); });
window.addEventListener('popstate', route);
$('#loading').classList.add('hidden');
route();
