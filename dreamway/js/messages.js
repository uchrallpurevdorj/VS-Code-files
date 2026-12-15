// Мессеж хуудас: хувийн чат, шууд шинэчлэгдэнэ (refresh хэрэггүй)
const DW = window.DW;
const $ = s => document.querySelector(s);
const esc = DW.esc;
const user = await DW.requireUser();
const role = await DW.myRole();
$('#loading').classList.add('hidden');
if (!role) {
  $('#lock').classList.remove('hidden');
  $('#lock').innerHTML = '<div class="panel empty lock"><b>Мессеж зөвхөн Community-ийн гишүүдэд нээлттэй</b><p class="muted">Сургалтад бүртгүүлж төлбөрөө төлсний дараа нээгдэнэ.</p><a class="btn btn--accent" href="../enroll/">Сургалтад бүртгүүлэх</a></div>';
  await new Promise(() => {});
}
const prof = await DW.getProfile(user.uid).catch(() => null) || {};
const ME = { uid: user.uid, name: user.name || prof.name || user.email.split('@')[0], role };
const msgr = $('#msgr'); msgr.classList.remove('hidden');
let CH = [], cur = null, unsub = null, MS = [];
const q = new URLSearchParams(location.search);
const other = c => { const o = c.members.find(m => m !== ME.uid); return { uid: o, name: (c.names || {})[o] || 'Гишүүн' }; };
const unread = c => c.lastBy !== ME.uid && c.lastAt > ((c.seen || {})[ME.uid] || 0);
const cid = o => DW.chatId(ME.uid, o.uid);

function paintList() {
  let L = CH.slice();
  if (cur && !L.some(c => c.id === cid(cur))) L.unshift({ id: cid(cur), members: [ME.uid, cur.uid], names: { [cur.uid]: cur.name }, last: 'Шинэ яриа', lastAt: Date.now(), lastBy: ME.uid, seen: {} });
  $('#mList').innerHTML = L.length ? L.map(c => { const o = other(c), u = unread(c);
    return `<button class="mrow${u ? ' unread' : ''}${cur && cur.uid === o.uid ? ' on' : ''}" data-o="${esc(o.uid)}" data-n="${esc(o.name)}"><span class="cav cav--sm">${esc(DW.initials(o))}</span><span class="mrow__b"><b>${esc(o.name)}</b><small>${c.lastBy === ME.uid ? 'Та: ' : ''}${esc(c.last || '')}</small></span>${u ? '<i></i>' : ''}</button>`; }).join('')
    : '<div class="msgr__e">Чат алга.<br>Community дээр гишүүний нэр дээр дараад «Мессеж бичих» товчийг дарна.<br><br><a class="btn btn--accent" href="../community/">Community нээх</a></div>';
}
function paintThread() {
  const box = $('#mM'); if (!box) return;
  const bottom = box.scrollHeight - box.scrollTop - box.clientHeight < 90;
  box.innerHTML = MS.length ? MS.map(m => `<div class="bub${m.uid === ME.uid ? ' me' : ''}">${esc(m.text).replace(/\n/g, '<br>')}<small>${DW.ago(m.createdAt)}</small></div>`).join('')
    : `<p class="msgr__e">${esc(cur.name)}-д анхны мессежээ бичээрэй 👋</p>`;
  if (bottom || box.dataset.fresh !== '1') { box.scrollTop = box.scrollHeight; box.dataset.fresh = '1'; }
}
function shell() {
  $('#mR').innerHTML = `<div class="msgr__h"><button class="msgr__back" id="mBack" aria-label="Буцах">←</button><span class="cav cav--sm">${esc(DW.initials(cur))}</span><b>${esc(cur.name)}</b></div>
    <div class="msgr__m" id="mM"><div class="loading" style="min-height:60px"><span class="spin"></span></div></div>
    <form class="msgr__f" id="mF" autocomplete="off"><input id="mI" maxlength="1000" placeholder="Мессеж бичих…" required><button class="btn btn--accent">Илгээх</button></form>`;
  $('#mBack').onclick = () => { msgr.classList.remove('thread'); if (unsub) unsub(); unsub = null; cur = null; history.replaceState(null, '', location.pathname); paintList(); };
  $('#mF').onsubmit = async ev => {
    ev.preventDefault(); const inp = $('#mI'), t = inp.value.trim(); if (!t || !cur) return;
    const btn = ev.target.querySelector('button'); btn.disabled = true; inp.value = '';
    try { await DW.chatSend(ME, cur, t); }
    catch (err) { inp.value = t; alert(DW.friendly(err)); }
    btn.disabled = false; inp.focus();
  };
}
let seenAt = 0;
function open(o) {
  if (unsub) unsub(); cur = { uid: o.uid, name: o.name || 'Гишүүн' }; MS = []; seenAt = 0;
  msgr.classList.add('thread'); shell(); paintList();
  const id = cid(cur);
  unsub = DW.chatWatchMsgs(id, L => {
    MS = L; paintThread();
    const last = L[L.length - 1];
    if (last && last.uid !== ME.uid && last.createdAt > seenAt) { seenAt = last.createdAt; DW.chatSeen(id, ME.uid); }
  }, e => { const b = $('#mM'); if (b) b.innerHTML = `<div class="alert">${esc(DW.friendly(e))}</div>`; });
  setTimeout(() => $('#mI') && $('#mI').focus(), 50);
}
$('#mList').addEventListener('click', e => { const r = e.target.closest('[data-o]'); if (r) open({ uid: r.dataset.o, name: r.dataset.n }); });
// Шинэ мессеж ирэхэд жагсаалт шууд шинэчлэгдэнэ
DW.chatWatchList(ME.uid, L => { CH = L; paintList(); }, e => { $('#mList').innerHTML = `<div class="alert">${esc(DW.friendly(e))}</div>`; });
$('#mR').innerHTML = '<p class="msgr__e">Зүүн талаас чатаа сонгоно уу 💬</p>';
paintList();
if (q.get('u') && q.get('u') !== ME.uid) open({ uid: q.get('u'), name: q.get('n') });
document.addEventListener('visibilitychange', () => { if (!document.hidden) paintThread(); });
setInterval(() => { if (cur && !document.hidden) paintThread(); }, 30000);
