// Community: төлбөр төлсөн сурагч + багш + админ. Пост, зураг, санал асуулга, pin, like, коммент.
const DW = window.DW;
const $ = s => document.querySelector(s);
const user = await DW.requireUser();
const role = await DW.myRole();
const staff = role === 'admin' || role === 'teacher';
$('#loading').classList.add('hidden');

if (!role) {
  $('#lock').classList.remove('hidden');
  $('#lock').innerHTML = `<div class="panel empty lock">
    <div class="lock__ic"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>
    <b>Community зөвхөн сурагчдад нээлттэй</b>
    <p class="muted">Сургалтад бүртгүүлж төлбөрөө төлсний дараа багш, бусад сурагчидтай эндээс харилцана.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><a class="btn btn--accent" href="../enroll/">Сургалтад бүртгүүлэх</a><a class="btn btn--ghost" href="../account/">Миний хуудас</a></div>
  </div>`;
  await new Promise(() => {});
}
$('#app').classList.remove('hidden');

const ME = { uid: user.uid, name: user.name || (await DW.getProfile(user.uid).catch(() => null) || {}).name || user.email.split('@')[0], role };
$('#meAv').textContent = DW.initials(ME);

const ICON = {
  heart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  chat: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  dots: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
};
const UA = x => `data-u="${DW.esc(x.uid || '')}" data-n="${DW.esc(x.name || '')}" data-r="${DW.esc(x.role || '')}"`;
const badge = r => r === 'student' ? '' : `<span class="rbadge rb-${r}">${DW.ROLES[r]}</span>`;
const linkify = t => DW.esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/@\[([^\]|]{1,60})\|([A-Za-z0-9_-]{6,40})\]/g, '<a class="mention ulink" data-u="$2" data-n="$1">@$1</a>').replace(/\n/g, '<br>');

// ---------- Composer ----------
const CATS = Object.entries(DW.CCATS).filter(([k]) => k !== 'news' || staff);
$('#ccat').innerHTML = CATS.map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
$('#ccat').value = 'q';
if (staff) $('#cpinL').classList.remove('hidden');
let IMGS = [];
const ta = $('#ctext');
const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 320) + 'px'; };
ta.addEventListener('focus', () => $('#cmore').classList.remove('hidden'));
ta.addEventListener('input', grow);

// Утасны зургийг ~1280px JPEG болгон шахна (Firestore баримтын хязгаарт багтаана)
function compress(file) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      let max = 1280, q = .75, out = '';
      for (let i = 0; i < 6; i++) {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        out = c.toDataURL('image/jpeg', q);
        if (out.length < 600000) break;
        max = Math.round(max * .8); q = Math.max(.5, q - .08);
      }
      URL.revokeObjectURL(url); res(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Зургийг уншиж чадсангүй.')); };
    img.src = url;
  });
}
function drawImgs() {
  $('#cimgs').innerHTML = IMGS.map((d, i) => `<div class="cthumb"><img src="${d}" alt=""><button type="button" data-rm="${i}" aria-label="Хасах">×</button></div>`).join('');
}
$('#cfile').onchange = async e => {
  const files = [...e.target.files].filter(f => f.type.startsWith('image/')).slice(0, 4 - IMGS.length);
  e.target.value = '';
  if (!files.length) { if (IMGS.length >= 4) msg('Нэг постод 4 хүртэл зураг.'); return; }
  msg('Зураг бэлдэж байна…');
  try { for (const f of files) IMGS.push(await compress(f)); msg(''); } catch (err) { msg(err.message); }
  drawImgs();
};
$('#cimgs').onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { IMGS.splice(+b.dataset.rm, 1); drawImgs(); } };

const optRow = (v = '') => `<div class="popt"><input maxlength="80" placeholder="Сонголт" value="${DW.esc(v)}"><button type="button" class="link" data-prm aria-label="Хасах">×</button></div>`;
$('#cpollBtn').onclick = () => {
  const p = $('#cpoll'), on = p.classList.toggle('hidden');
  $('#cpollBtn').classList.toggle('on', !on);
  if (!on && !$('#popts').children.length) $('#popts').innerHTML = optRow() + optRow();
};
$('#paddopt').onclick = () => { if ($('#popts').children.length < 6) $('#popts').insertAdjacentHTML('beforeend', optRow()); };
$('#popts').onclick = e => { if (e.target.closest('[data-prm]') && $('#popts').children.length > 2) e.target.closest('.popt').remove(); };

const msg = (t, ok) => { $('#cmsg').textContent = t; $('#cmsg').className = 'msg' + (ok ? ' ok' : ''); };
$('#cmp').onsubmit = async e => {
  e.preventDefault();
  const text = ta.value.trim();
  const poll = $('#cpoll').classList.contains('hidden') ? [] : [...$('#popts').querySelectorAll('input')].map(i => i.value.trim()).filter(Boolean);
  if (!$('#cpoll').classList.contains('hidden') && poll.length < 2) return msg('Санал асуулгад 2-оос доошгүй сонголт бичнэ үү.');
  if (!text && !IMGS.length) return msg('Пост хоосон байна.');
  const b = $('#cpost'); b.disabled = true; b.textContent = 'Нийтэлж байна…';
  try {
    await DW.cCreate({ uid: ME.uid, name: ME.name, role: ME.role, cat: $('#ccat').value, text, imgs: IMGS, poll, pinned: staff && $('#cpin').checked });
    ta.value = ''; grow(); IMGS = []; drawImgs(); $('#popts').innerHTML = ''; $('#cpoll').classList.add('hidden'); $('#cpollBtn').classList.remove('on'); $('#cpin').checked = false;
    $('#cmore').classList.add('hidden'); msg('');
    await loadFeed();
  } catch (err) { msg(DW.friendly(err)); }
  b.disabled = false; b.textContent = 'Нийтлэх';
};

// ---------- Feed ----------
let POSTS = [], CAT = '';
const IMGCACHE = {};
function chips() {
  const n = k => POSTS.filter(p => !k || p.cat === k).length;
  $('#chips').innerHTML = [['', 'Бүгд'], ...Object.entries(DW.CCATS)].map(([k, v]) => `<button class="cchip${CAT === k ? ' on' : ''}" data-cat="${k}">${v} <small>${n(k)}</small></button>`).join('');
}
$('#chips').onclick = e => { const c = e.target.closest('[data-cat]'); if (c) { CAT = c.dataset.cat; chips(); drawFeed(); } };

async function loadFeed() {
  POSTS = await DW.cPosts();
  $('#sPosts').textContent = POSTS.length;
  chips(); drawFeed();
}
function sorted() { return POSTS.filter(p => !CAT || p.cat === CAT).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.createdAt - a.createdAt); }

function card(p) {
  const mine = p.uid === ME.uid, canDel = mine || staff;
  const n = (p.imgs || []).length;
  return `<article class="panel cpost${p.pinned ? ' is-pin' : ''}" data-id="${DW.esc(p.id)}">
    ${p.pinned ? '<div class="cpin-tag">📌 Pin хийсэн</div>' : ''}
    <header class="cpost__h"><span class="cav cav--${p.role} ulink" ${UA(p)}>${DW.esc(DW.initials(p))}</span>
      <div><b class="ulink" ${UA(p)}>${DW.esc(p.name || 'Хэрэглэгч')}</b> ${badge(p.role)}<small class="muted">${DW.ago(p.createdAt)} · ${DW.CCATS[p.cat] || ''}</small></div>
      ${canDel || staff ? `<div class="cmenu"><button class="cbtn cbtn--i" data-menu aria-label="Цэс">${ICON.dots}</button><div class="cmenu__l hidden">
        ${staff ? `<button data-pin>${p.pinned ? 'Pin болиулах' : '📌 Pin хийх'}</button>` : ''}${canDel ? '<button data-del class="danger">Устгах</button>' : ''}</div></div>` : ''}
    </header>
    ${p.text ? `<div class="cpost__t">${linkify(p.text)}</div>` : ''}
    ${n ? `<div class="cgal cgal--${Math.min(n, 4)}">${p.imgs.map(id => `<button class="cgal__i" data-img="${DW.esc(id)}"><span class="spin"></span></button>`).join('')}</div>` : ''}
    ${(p.poll || []).length ? `<div class="cpoll" data-poll>${p.poll.map((o, i) => `<button class="cpoll__o" data-vote="${i}"><span class="cpoll__bar"></span><span class="cpoll__l">${DW.esc(o)}</span><span class="cpoll__p"></span></button>`).join('')}<small class="muted cpoll__n"></small></div>` : ''}
    <footer class="cpost__f"><button class="cact" data-like>${ICON.heart}<span>0</span></button><button class="cact" data-com>${ICON.chat}<span>0</span> коммент</button></footer>
    <div class="ccoms hidden"></div>
  </article>`;
}
function drawFeed() {
  const l = sorted();
  $('#feed').innerHTML = l.map(card).join('') || `<div class="panel empty"><b>Одоохондоо пост алга</b><p class="muted">Эхний постоо дээрээс бичээрэй 👋</p></div>`;
  l.forEach(p => { meta(p); (p.imgs || []).forEach(id => img(p.id, id)); });
}
const el = id => document.querySelector(`.cpost[data-id="${CSS.escape(id)}"]`);
async function img(pid, id) {
  try {
    const d = IMGCACHE[id] || (IMGCACHE[id] = await DW.cImg(id));
    const b = el(pid) && el(pid).querySelector(`[data-img="${CSS.escape(id)}"]`);
    if (b) b.innerHTML = d ? `<img src="${d}" alt="" loading="lazy">` : '';
  } catch {}
}
const META = {};
async function meta(p) {
  try { META[p.id] = await DW.cMeta(p, ME.uid); paintMeta(p); } catch (e) { console.warn('meta', e); }
}
function paintMeta(p) {
  const m = META[p.id], c = el(p.id); if (!m || !c) return;
  const lk = c.querySelector('[data-like]'); lk.classList.toggle('on', m.liked); lk.querySelector('span').textContent = m.likes;
  c.querySelector('[data-com] span').textContent = m.comments;
  const poll = c.querySelector('[data-poll]');
  if (poll) {
    const tot = m.votes.reduce((a, b) => a + b, 0), voted = m.myVote !== null;
    poll.classList.toggle('voted', voted);
    poll.querySelectorAll('[data-vote]').forEach((b, i) => {
      const pc = tot ? Math.round(m.votes[i] / tot * 100) : 0;
      b.classList.toggle('mine', m.myVote === i);
      b.querySelector('.cpoll__bar').style.width = (voted ? pc : 0) + '%';
      b.querySelector('.cpoll__p').textContent = voted ? pc + '%' : '';
    });
    poll.querySelector('.cpoll__n').textContent = `${tot} санал${voted ? ' · дахин дарж саналаа солино' : ' · сонголтоо дарна уу'}`;
  }
}

$('#feed').onclick = async e => {
  const c = e.target.closest('.cpost'); if (!c) return;
  const p = POSTS.find(x => x.id === c.dataset.id); if (!p) return;
  const m = META[p.id];
  if (e.target.closest('[data-menu]')) { c.querySelector('.cmenu__l').classList.toggle('hidden'); return; }
  if (e.target.closest('[data-del]')) {
    if (!confirm('Энэ постыг устгах уу?')) return;
    try { await DW.cDelete(p); await loadFeed(); } catch (err) { alert(DW.friendly(err)); }
    return;
  }
  if (e.target.closest('[data-pin]')) { try { await DW.cPin(p.id, !p.pinned); await loadFeed(); } catch (err) { alert(DW.friendly(err)); } return; }
  if (e.target.closest('[data-like]') && m) {
    m.liked = !m.liked; m.likes += m.liked ? 1 : -1; paintMeta(p);
    try { await DW.cLike(p.id, ME.uid, m.liked); } catch (err) { m.liked = !m.liked; m.likes += m.liked ? 1 : -1; paintMeta(p); alert(DW.friendly(err)); }
    return;
  }
  const v = e.target.closest('[data-vote]');
  if (v && m) {
    const o = +v.dataset.vote, prev = m.myVote, next = prev === o ? null : o;
    if (prev !== null) m.votes[prev]--; if (next !== null) m.votes[next]++; m.myVote = next; paintMeta(p);
    try { await DW.cVote(p.id, ME.uid, next); } catch (err) { alert(DW.friendly(err)); meta(p); }
    return;
  }
  const im = e.target.closest('[data-img] img');
  if (im) { $('#lbox img').src = im.src; $('#lbox').classList.remove('hidden'); return; }
  if (e.target.closest('[data-com]')) { const box = c.querySelector('.ccoms'); if (box.classList.toggle('hidden')) return; loadComs(p); return; }
  const dc = e.target.closest('[data-dcom]');
  if (dc) { if (!confirm('Коммент устгах уу?')) return; try { await DW.cDelComment(p.id, dc.dataset.dcom); loadComs(p); } catch (err) { alert(DW.friendly(err)); } }
};
document.addEventListener('click', e => { if (!e.target.closest('.cmenu')) document.querySelectorAll('.cmenu__l').forEach(x => x.classList.add('hidden')); });
$('#lbox').onclick = () => $('#lbox').classList.add('hidden');
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#lbox').classList.add('hidden'); });

async function loadComs(p) {
  const box = el(p.id).querySelector('.ccoms');
  box.innerHTML = '<div class="loading" style="min-height:60px"><span class="spin"></span></div>';
  let cs = [];
  try { cs = await DW.cComments(p.id); } catch (err) { box.innerHTML = `<div class="alert">${DW.esc(DW.friendly(err))}</div>`; return; }
  if (META[p.id]) { META[p.id].comments = cs.length; paintMeta(p); }
  box.innerHTML = cs.map(c => `<div class="ccom"><span class="cav cav--sm cav--${c.role} ulink" ${UA(c)}>${DW.esc(DW.initials(c))}</span><div class="ccom__b"><b class="ulink" ${UA(c)}>${DW.esc(c.name)}</b> ${badge(c.role)}<small class="muted">${DW.ago(c.createdAt)}</small><p>${linkify(c.text)}</p></div>${c.uid === ME.uid || staff ? `<button class="link" data-dcom="${DW.esc(c.id)}" aria-label="Устгах">×</button>` : ''}</div>`).join('')
    + `<form class="ccom__f"><span class="cav cav--sm">${DW.esc(DW.initials(ME))}</span><input maxlength="2000" placeholder="Коммент бичих…" required><button class="btn">Илгээх</button></form>`;
  box.querySelector('form').onsubmit = async ev => {
    ev.preventDefault(); const inp = ev.target.querySelector('input'), t = inp.value.trim(); if (!t) return;
    const btn = ev.target.querySelector('button'); btn.disabled = true;
    try { await DW.cComment(p.id, { uid: ME.uid, name: ME.name, role: ME.role, text: t }); await loadComs(p); el(p.id).querySelector('.ccom__f input').focus(); }
    catch (err) { alert(DW.friendly(err)); btn.disabled = false; }
  };
}

// ---------- Sidebar ----------
DW.listTeachers().then(t => {
  $('#sTeach').textContent = t.length;
  $('#teachers').innerHTML = t.map(x => `<div class="cteach__r ulink" data-u="${DW.esc(x.uid)}" data-n="${DW.esc(x.name || x.email)}" data-r="teacher"><span class="cav cav--sm cav--teacher">${DW.esc(DW.initials(x))}</span><b>${DW.esc(x.name || x.email)}</b></div>`).join('') || '<p class="muted" style="margin:0">Багш нэмэгдээгүй байна.</p>';
}).catch(() => $('#teachBox').classList.add('hidden'));

try { await loadFeed(); }
catch (err) { $('#feed').innerHTML = `<div class="alert">${DW.esc(DW.friendly(err))}</div>`; }

import('./cprofile.js?v=51').then(m => m.init(ME)).catch(e => console.error('cprofile', e));
