// Community: гишүүний профайл + хувийн чат
const DW = window.DW;
const $ = s => document.querySelector(s);
const esc = DW.esc;
export function init(ME) {
  const root = document.createElement('div');
  root.innerHTML = `<div class="ovl hidden" id="pOvl"><div class="pmod" id="pMod"></div></div><div class="ovl hidden" id="gOvl"><div class="pmod" id="gMod"><button class="x" data-close aria-label="Хаах">×</button><h4 style="margin:0 0 12px;font:900 18px var(--font)">👥 Гишүүд <small class="muted" id="gN"></small></h4><input class="gsearch" id="gQ" placeholder="Нэрээр хайх…"><div id="gList"></div></div></div><div class="ovl hidden" id="mOvl"><div class="msgr" id="msgr">
    <div class="msgr__l"><h4>💬 Мессеж</h4><div class="msgr__list" id="mList"></div></div>
    <div class="msgr__r" id="mR"></div><button class="x" id="mX" aria-label="Хаах">×</button></div></div>`;
  document.body.append(...root.children); document.body.append($('#pOvl'));
  const pOvl = $('#pOvl'), mOvl = $('#mOvl'), msgr = $('#msgr');
  let CH = [], cur = null, timer = null, listTimer = null;
  const roleB = r => (r && r !== 'student' && DW.ROLES[r]) ? `<span class="rbadge rb-${esc(r)}">${DW.ROLES[r]}</span>` : '';
  const other = c => { const o = c.members.find(m => m !== ME.uid); return { uid: o, name: (c.names || {})[o] || 'Гишүүн' }; };
  const unread = c => c.lastBy !== ME.uid && c.lastAt > ((c.seen || {})[ME.uid] || 0);

  // ---------- Профайл ----------
  async function openProfile(u) {
    pOvl.classList.remove('hidden');
    const m = $('#pMod');
    m.innerHTML = `<button class="x" data-close aria-label="Хаах">×</button><div class="loading" style="min-height:120px"><span class="spin"></span></div>`;
    let st = null, all = [], posts = [];
    try { [st, all, posts] = await Promise.all([DW.getVStats(u.uid), DW.listVStats(), DW.cUserPosts(u.uid)]); } catch (e) { console.warn(e); }
    const w = st ? st.words : 0, pts = st ? st.points : 0, c = DW.titleOf(w);
    const place = st && pts > 0 ? 1 + all.filter(v => v.points > pts).length : 0;
    const self = u.uid === ME.uid;
    m.innerHTML = `<button class="x" data-close aria-label="Хаах">×</button>
      <div class="pm__h"><span class="cav cav--${esc(u.role || 'student')}">${esc(DW.initials(u))}</span><div><b>${esc(u.name || 'Гишүүн')}</b>${roleB(u.role)}<small>${self ? 'Энэ бол та' : 'Community гишүүн'}</small></div></div>
      <div class="pm__t"><span>${c.t[2]}</span><div><b>${c.t[1]}</b><small>${c.next ? `«${c.next[1]}» хүртэл ${c.next[0] - w} үг` : 'Дээд цол'}</small></div></div>
      <div class="pm__st"><div><b>${w}</b><small>Үг</small></div><div><b>${pts}</b><small>Оноо</small></div><div><b>${place ? '#' + place : '—'}</b><small>Чансаа</small></div><div><b>🔥${DW.curStreak(st)}</b><small>Өдөр</small></div></div>
      ${DW.badgeRow(st)}
      <h4 class="pm__h4">Постууд (${posts.length})</h4>
      ${posts.slice(0, 3).map(p => `<div class="pm__p">${esc(p.text || '📷 Зураг')}</div>`).join('') || '<p class="muted" style="margin:0;font-size:13px">Пост байхгүй.</p>'}
      ${self ? '' : `<button class="btn btn--accent pm__go" data-msg>💬 Мессеж бичих</button>`}`;
    const go = m.querySelector('[data-msg]'); if (go) go.onclick = () => { pOvl.classList.add('hidden'); openMsgr(u); };
  }
  pOvl.addEventListener('click', e => { if (e.target === pOvl || e.target.closest('[data-close]')) pOvl.classList.add('hidden'); });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-u]'); if (!a || !a.dataset.u) return;
    openProfile({ uid: a.dataset.u, name: a.dataset.n, role: a.dataset.r });
  });

  // ---------- Гишүүдийн жагсаалт ----------
  const gOvl = $('#gOvl'); let MEM = [];
  const ord = { admin: 0, teacher: 1, student: 2 };
  function paintMem() {
    const q = $('#gQ').value.trim().toLowerCase();
    const L = MEM.filter(m => !q || (m.name || '').toLowerCase().includes(q));
    $('#gList').innerHTML = L.map(m => `<div class="grow ulink" data-u="${esc(m.uid)}" data-n="${esc(m.name || '')}" data-r="${esc(m.role || '')}"><span class="cav cav--sm cav--${esc(m.role || 'student')}">${esc(DW.initials(m))}</span><b>${esc(m.name || 'Гишүүн')}${m.uid === ME.uid ? ' <small class="muted">(та)</small>' : ''}</b>${roleB(m.role)}</div>`).join('') || '<p class="muted" style="margin:8px 0">Олдсонгүй.</p>';
  }
  async function loadMem() {
    try { MEM = (await DW.cMembers()).sort((a, b) => (ord[a.role] ?? 3) - (ord[b.role] ?? 3) || (a.name || '').localeCompare(b.name || '')); } catch (e) { console.warn(e); }
    $('#memCnt').textContent = MEM.length ? MEM.length : ''; $('#gN').textContent = MEM.length ? '· ' + MEM.length : ''; paintMem();
  }
  $('#memBtn').onclick = () => { gOvl.classList.remove('hidden'); loadMem(); $('#gQ').focus(); };
  $('#gQ').oninput = paintMem;
  gOvl.addEventListener('click', e => { if (e.target === gOvl || e.target.closest('[data-close]')) gOvl.classList.add('hidden'); });
  DW.cJoin(ME).then(() => ME.role === 'admin' ? DW.cSyncMembers().catch(e => console.warn('sync', e)) : 0).then(loadMem).catch(e => { console.warn(e); loadMem(); });


  // ---------- @mention ----------
  const PICK = new Map(); // нэр (жижиг үсгээр) → uid
  const clean = n => String(n || '').replace(/[\[\]|]/g, '').trim();
  const dd = document.createElement('div'); dd.className = 'mdd hidden'; document.body.append(dd);
  let ddEl = null, ddStart = 0, ddIdx = 0, ddList = [];
  function closeDD() { dd.classList.add('hidden'); ddEl = null; }
  function paintDD() {
    dd.innerHTML = ddList.map((m, i) => `<button type="button" class="mdd__i${i === ddIdx ? ' on' : ''}" data-i="${i}"><span class="cav cav--sm cav--${esc(m.role || 'student')}">${esc(DW.initials(m))}</span><b>${esc(m.name)}</b>${roleB(m.role)}</button>`).join('');
  }
  function pick(i) {
    const m = ddList[i]; if (!m || !ddEl) return; const el = ddEl, v = el.value, caret = el.selectionStart;
    const nm = clean(m.name); PICK.set(nm.toLowerCase(), m.uid);
    el.value = v.slice(0, ddStart) + '@' + nm + ' ' + v.slice(caret); const pos = ddStart + nm.length + 2; el.setSelectionRange(pos, pos);
    el.dispatchEvent(new Event('input', { bubbles: true })); closeDD(); el.focus();
  }
  document.addEventListener('input', e => {
    const el = e.target; if (!el.matches || !el.matches('#ctext, .ccom__f input')) return;
    const before = el.value.slice(0, el.selectionStart), m = before.match(/(^|\s)@([^\s@\[\]]{0,30})$/);
    if (!m) return closeDD();
    if (!MEM.length) loadMem();
    const q = m[2].toLowerCase(); ddStart = before.length - m[2].length - 1;
    ddList = MEM.filter(x => x.uid !== ME.uid && (x.name || '').toLowerCase().includes(q)).slice(0, 6);
    if (!ddList.length) return closeDD();
    ddEl = el; ddIdx = 0; paintDD();
    const r = el.getBoundingClientRect(); dd.style.left = Math.max(8, Math.min(r.left, innerWidth - 268)) + 'px';
    dd.classList.remove('hidden'); const h = dd.offsetHeight; dd.style.top = (r.bottom + h + 8 > innerHeight && r.top > h + 8 ? r.top - h - 6 : r.bottom + 4) + 'px';
  });
  document.addEventListener('keydown', e => {
    if (dd.classList.contains('hidden') || !ddEl) return;
    if (e.key === 'ArrowDown') { ddIdx = (ddIdx + 1) % ddList.length; paintDD(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { ddIdx = (ddIdx + ddList.length - 1) % ddList.length; paintDD(); e.preventDefault(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { pick(ddIdx); e.preventDefault(); e.stopPropagation(); }
    else if (e.key === 'Escape') closeDD();
  }, true);
  dd.addEventListener('mousedown', e => { const b = e.target.closest('[data-i]'); if (b) { e.preventDefault(); pick(+b.dataset.i); } });
  document.addEventListener('click', e => { if (!e.target.closest('.mdd') && !e.target.matches('#ctext, .ccom__f input')) closeDD(); });
  // Илгээхдээ «@Нэр»-ийг «@[Нэр|uid]» болгож, дурдагдсан хүнд мэдэгдэл үүсгэнэ
  function tokenize(text) {
    const found = new Map(); let out = String(text || '');
    const names = new Map([...PICK]); MEM.forEach(m => { const n = clean(m.name).toLowerCase(); if (n && !names.has(n)) names.set(n, m.uid); });
    [...names.keys()].sort((a, b) => b.length - a.length).forEach(n => {
      const uid = names.get(n); if (uid === ME.uid) return;
      const re = new RegExp('(^|\\s)@' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[\\s.,!?:;)])', 'gi');
      out = out.replace(re, (all, pre) => { found.set(uid, 1); const real = (MEM.find(m => m.uid === uid) || {}).name || n; return `${pre}@[${clean(real)}|${uid}]`; });
    });
    return { text: out, uids: [...found.keys()] };
  }
  const _cCreate = DW.cCreate, _cComment = DW.cComment;
  const notify = (uids, pid) => Promise.all(uids.map(to => DW.cNote({ to, fromName: ME.name, pid }).catch(e => console.warn('note', e))));
  DW.cCreate = async p => { const t = tokenize(p.text); const id = await _cCreate({ ...p, text: t.text }); if (t.uids.length) await notify(t.uids, id); return id; };
  DW.cComment = async (pid, c) => { const t = tokenize(c.text); const r = await _cComment(pid, { ...c, text: t.text }); if (t.uids.length) await notify(t.uids, pid); return r; };

  // ---------- Таныг дурдсан мэдэгдэл ----------
  const nb = document.createElement('div'); nb.className = 'mbox hidden'; const tool = document.querySelector('.ctool'); if (tool) tool.before(nb);
  let NOTES = [];
  function paintNotes() {
    nb.classList.toggle('hidden', !NOTES.length);
    nb.innerHTML = NOTES.map(n => `<div class="mbox__r"><span>🔔</span><button type="button" data-np="${esc(n.pid)}" data-nid="${esc(n.id)}"><b>${esc(n.fromName || 'Гишүүн')}</b> таныг дурдлаа <em>Харах →</em></button><button type="button" class="mbox__x" data-nx="${esc(n.id)}" aria-label="Хаах">×</button></div>`).join('');
  }
  nb.addEventListener('click', async e => {
    const x = e.target.closest('[data-nx]'); if (x) { DW.cNoteDel(x.dataset.nx).catch(() => {}); return; }
    const b = e.target.closest('[data-np]'); if (!b) return;
    const art = document.querySelector(`.cpost[data-id="${CSS.escape(b.dataset.np)}"]`); DW.cNoteDel(b.dataset.nid).catch(() => {});
    if (!art) { alert('Энэ пост олдсонгүй (устсан эсвэл хуучирсан байж магадгүй).'); return; }
    art.scrollIntoView({ behavior: 'smooth', block: 'center' }); art.classList.add('flash'); setTimeout(() => art.classList.remove('flash'), 2400);
    const c = art.querySelector('.ccoms'); if (c && c.classList.contains('hidden')) { const btn = art.querySelector('[data-com]'); btn && btn.click(); }
  });
  try { DW.cNotesWatch(ME.uid, L => { NOTES = L; paintNotes(); }, () => {}); } catch (e) { console.warn(e); }

  // ---------- Мессенжер ----------
  async function loadList() {
    try { CH = await DW.chatList(ME.uid); } catch (e) { console.warn(e); CH = CH || []; }
    paintBadge(); if (!mOvl.classList.contains('hidden')) paintList();
  }
  function paintBadge() {
    const n = CH.filter(unread).length, b = $('#msgN');
    b.textContent = n; b.classList.toggle('hidden', !n); document.title = (n ? `(${n}) ` : '') + document.title.replace(/^\(\d+\) /, '');
  }
  function paintList() {
    $('#mList').innerHTML = CH.length ? CH.map(c => { const o = other(c), u = unread(c);
      return `<button class="mrow${u ? ' unread' : ''}${cur && cur.uid === o.uid ? ' on' : ''}" data-o="${esc(o.uid)}" data-n="${esc(o.name)}"><span class="cav cav--sm">${esc(DW.initials(o))}</span><span class="mrow__b"><b>${esc(o.name)}</b><small>${c.lastBy === ME.uid ? 'Та: ' : ''}${esc(c.last || '')}</small></span>${u ? '<i></i>' : ''}</button>`; }).join('')
      : '<p class="msgr__e">Чат алга.<br>Гишүүний нэр дээр дараад «Мессеж бичих» товчийг дарна.</p>';
  }
  $('#mList').addEventListener('click', e => { const r = e.target.closest('[data-o]'); if (r) openMsgr({ uid: r.dataset.o, name: r.dataset.n }); });
  function shell(o) {
    $('#mR').innerHTML = `<div class="msgr__h"><button class="msgr__back" id="mBack" aria-label="Буцах">←</button><span class="cav cav--sm ulink" data-u="${esc(o.uid)}" data-n="${esc(o.name)}">${esc(DW.initials(o))}</span><b class="ulink" data-u="${esc(o.uid)}" data-n="${esc(o.name)}">${esc(o.name)}</b></div>
      <div class="msgr__m" id="mM"><div class="loading" style="min-height:60px"><span class="spin"></span></div></div>
      <form class="msgr__f" id="mF" autocomplete="off"><input id="mI" maxlength="1000" placeholder="Мессеж бичих…" required><button class="btn btn--accent">Илгээх</button></form>`;
    $('#mBack').onclick = () => { msgr.classList.remove('thread'); cur = null; clearInterval(timer); paintList(); };
    $('#mF').onsubmit = async ev => {
      ev.preventDefault(); const inp = $('#mI'), t = inp.value.trim(); if (!t || !cur) return;
      const btn = ev.target.querySelector('button'); btn.disabled = true; inp.value = '';
      try { await DW.chatSend(ME, cur, t); await loadMsgs(true); await loadList(); }
      catch (err) { inp.value = t; alert(DW.friendly(err)); }
      btn.disabled = false; inp.focus();
    };
  }
  let lastN = -1;
  async function loadMsgs(force) {
    if (!cur) return; const o = cur;
    let ms = []; try { ms = await DW.chatMsgs(DW.chatId(ME.uid, o.uid)); } catch (e) { console.warn(e); }
    if (!cur || cur.uid !== o.uid) return;
    const box = $('#mM'); if (!box) return;
    if (!force && ms.length === lastN) return; lastN = ms.length;
    const bottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80 || force;
    box.innerHTML = ms.length ? ms.map(m => `<div class="bub${m.uid === ME.uid ? ' me' : ''}">${esc(m.text).replace(/\n/g, '<br>')}<small>${DW.ago(m.createdAt)}</small></div>`).join('')
      : `<p class="msgr__e">${esc(o.name)}-д анхны мессежээ бичээрэй 👋</p>`;
    if (bottom) box.scrollTop = box.scrollHeight;
    DW.chatSeen(DW.chatId(ME.uid, o.uid), ME.uid).then(() => { const c = CH.find(x => x.id === DW.chatId(ME.uid, o.uid)); if (c) { c.seen = { ...(c.seen || {}), [ME.uid]: Date.now() }; paintBadge(); paintList(); } });
  }
  async function openMsgr(o) {
    location.href = '../messages/' + (o ? `?u=${encodeURIComponent(o.uid)}&n=${encodeURIComponent(o.name || '')}` : ''); return;
    mOvl.classList.remove('hidden'); document.body.style.overflow = 'hidden';
    if (!CH.length) await loadList(); paintList();
    if (!o) { msgr.classList.remove('thread'); $('#mR').innerHTML = '<p class="msgr__e">Чат сонгоно уу.</p>'; return; }
    cur = o; lastN = -1; msgr.classList.add('thread'); shell(o); paintList();
    await loadMsgs(true); $('#mI') && $('#mI').focus();
    clearInterval(timer); timer = setInterval(() => { if (!document.hidden) { loadMsgs(); loadList(); } }, 4000);
  }
  function closeMsgr() { mOvl.classList.add('hidden'); document.body.style.overflow = ''; clearInterval(timer); cur = null; msgr.classList.remove('thread'); }
  $('#mX').onclick = closeMsgr;
  mOvl.addEventListener('click', e => { if (e.target === mOvl) closeMsgr(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeMsgr(); gOvl.classList.add('hidden'); pOvl.classList.add('hidden'); } });
  $('#msgBtn').onclick = () => openMsgr(null);
  if (new URLSearchParams(location.search).get('msg')) openMsgr(null);
  try { DW.chatWatchList(ME.uid, L => { CH = L; paintBadge(); }); } catch (e) { console.warn(e); }
}
