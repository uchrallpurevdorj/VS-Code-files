// Үгийн чэллэнж: өдөрт 10 үг (карт → шалгалт), оноо, цол, чансаа
const DW = window.DW;
const $ = s => document.querySelector(s);
const user = await DW.requireUser();
$('#loading').classList.add('hidden'); $('#app').classList.remove('hidden');
const me = user.name || user.email.split('@')[0];
let BANK = [], MY = null, MISS = {}, RES = [];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const speak = t => { try { const u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; u.rate = .85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* дэмжигдээгүй */ } };

function drawMe() {
  const w = MY ? MY.words : 0, t = DW.titleOf(w);
  $('#vme').innerHTML = `<div class="vme__t"><span>${t.t[2]}</span><div><b>${t.t[1]}</b><small>${w} үг · ${MY ? MY.points : 0} оноо</small></div></div><div class="vme__s"><b>🔥 ${MY && MY.lastDay && (MY.lastDay === DW.today() || MY.lastDay === ((d => { d.setDate(d.getDate() - 1); return DW.ymd(d); })(new Date()))) ? MY.streak : 0}</b><small>өдөр дараалсан</small></div>`;
}
async function init() {
  [BANK, MY] = await Promise.all([DW.listWords(), DW.getVStats(user.uid)]);
  MISS = ((await DW.getVMiss(user.uid).catch(() => null)) || {}).words || {};
  drawMe(); drawTitles();
  if (!BANK.length) { $('#vEmpty').classList.remove('hidden'); return; }
  $('#vGame').classList.remove('hidden');
  start(false);
}

// ---- Өдрийн чэллэнж ----
let W = [], step = 0, ans = [], mode = 'cards', practice = false;
function start(again, list) {
  practice = !!again || !!list || (MY && MY.lastDay === DW.today());
  W = list || DW.dailyWords(BANK, DW.today()); step = 0; ans = []; RES = []; mode = 'cards';
  if (MY && MY.lastDay === DW.today() && !again) { return doneView(null); }
  cards();
}
const bar = p => { $('#vbar').style.width = p + '%'; };
function cards() {
  bar(step / (W.length * 2) * 100);
  const w = W[step];
  $('#vStage').innerHTML = `<p class="muted vs">${practice ? 'Давтлага (оноогүй)' : 'Өнөөдрийн үгс'} · карт ${step + 1} / ${W.length}</p>
    <div class="fc" id="fc" tabindex="0" role="button" aria-label="Картыг эргүүлэх"><div class="fc__in"><div class="fc__f"><span class="fc__kr">${DW.esc(w.kr)}</span><button class="sbtn" id="spk" type="button">🔊 Сонсох</button><small>Дарж утгыг харна</small></div><div class="fc__b"><span class="fc__mn">${DW.esc(w.mn)}</span>${w.ex ? `<p>${DW.esc(w.ex)}</p>` : ''}</div></div></div>
    <div class="vact"><button class="btn btn--line" id="prev" ${step ? '' : 'disabled'}>← Өмнөх</button><button class="btn btn--accent" id="next">${step === W.length - 1 ? 'Шалгалт эхлэх →' : 'Дараагийн →'}</button></div>`;
  const fc = $('#fc'); fc.onclick = e => { if (e.target.id === 'spk') { speak(w.kr); return; } fc.classList.toggle('flip'); };
  fc.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fc.classList.toggle('flip'); } };
  $('#prev').onclick = () => { step--; cards(); };
  $('#next').onclick = () => { if (step < W.length - 1) { step++; cards(); } else { step = 0; mode = 'quiz'; quiz(); } };
}
function quiz() {
  bar((W.length + step) / (W.length * 2) * 100);
  const w = W[step];
  const pool = BANK.filter(x => x.id !== w.id && x.mn !== w.mn);
  const opts = shuffle([w, ...shuffle(pool).slice(0, 3)]);
  $('#vStage').innerHTML = `<p class="muted vs">Шалгалт · ${step + 1} / ${W.length}</p>
    <div class="qk"><span class="fc__kr">${DW.esc(w.kr)}</span><button class="sbtn" id="spk" type="button">🔊</button></div>
    <p class="qk__q">Энэ үг юу гэсэн утгатай вэ?</p>
    <div class="qopts">${opts.map((o, i) => `<button class="qopt" data-i="${i}">${DW.esc(o.mn)}</button>`).join('')}</div>`;
  $('#spk').onclick = () => speak(w.kr);
  $('#vStage').querySelectorAll('.qopt').forEach(b => b.onclick = () => {
    const o = opts[+b.dataset.i], good = o.id === w.id; ans.push(good); RES.push({ w, good });
    $('#vStage').querySelectorAll('.qopt').forEach((x, i) => { x.disabled = true; if (opts[i].id === w.id) x.classList.add('good'); });
    if (!good) b.classList.add('bad');
    setTimeout(() => { if (step < W.length - 1) { step++; quiz(); } else finish(); }, good ? 650 : 1300);
  });
}
async function finish() {
  bar(100);
  const correct = ans.filter(Boolean).length; let res = null;
  DW.vocabMiss(user.uid, me, RES).then(() => DW.getVMiss(user.uid)).then(m => { MISS = (m && m.words) || {}; drawMiss(); }).catch(e => console.warn('miss', e));
  if (!practice) {
    $('#vStage').innerHTML = '<div class="loading" style="min-height:160px"><span class="spin"></span></div>';
    try { res = await DW.vocabFinish(user.uid, me, correct, W.length); MY = res.st; }
    catch (e) { res = { err: DW.friendly(e) }; }
    drawMe(); drawTitles();
  }
  doneView({ correct, res });
}
function doneView(r) {
  bar(100);
  if (!r) { // өнөөдөр аль хэдийн хийсэн
    $('#vStage').innerHTML = `<div class="vdone"><span class="vdone__ic">✅</span><h3>Өнөөдрийн чэллэнжийг дууслаа!</h3><p class="muted">Маргааш шинэ 10 үг гарна. Дараагийн өдрийн дараалал таслагдахгүй байхаар эргэж ирээрэй. 🔥</p>
      <div class="vact"><button class="btn btn--line" id="again">Дахин давтах (оноогүй)</button><button class="btn btn--accent" data-go="rank">Чансаа харах</button></div></div>`;
  } else {
    const { correct, res } = r, pr = res && !res.err && !res.done;
    $('#vStage').innerHTML = `<div class="vdone"><span class="vdone__ic">${correct === W.length ? '🏆' : correct >= 7 ? '🎉' : '💪'}</span><h3>${correct} / ${W.length} зөв</h3>
      ${pr ? `<p class="vpts">+${res.pts} оноо <small>(${correct * 10} үгийн + ${correct === W.length ? '20 төгс + ' : ''}${res.streakBonus} дарааллын)</small></p>` : ''}
      ${res && res.err ? `<p class="alert" style="text-align:left">Оноо хадгалж чадсангүй: ${DW.esc(res.err)}</p>` : ''}
      ${practice ? '<p class="muted">Давтлага тул оноо нэмэгдэхгүй.</p>' : ''}
      <div class="vact"><button class="btn btn--line" id="again">Дахин давтах</button><button class="btn btn--accent" data-go="rank">Чансаа харах</button></div></div>`;
  }
  $('#again').onclick = () => start(true);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go="rank"]'); if (b) tab('rank'); });

// ---- Табууд, чансаа, цол ----
function tab(t) {
  document.querySelectorAll('#vtabs button').forEach(x => x.classList.toggle('on', x.dataset.t === t));
  ['today', 'rank', 'titles', 'miss'].forEach(k => $('#t-' + k).classList.toggle('hidden', k !== t));
  if (t === 'miss') drawMiss();
  if (t === 'rank') board(document.querySelector('#rtabs .on').dataset.p);
}
$('#vtabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) tab(b.dataset.t); };
$('#rtabs').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; document.querySelectorAll('#rtabs button').forEach(x => x.classList.toggle('on', x === b)); board(b.dataset.p); };
async function board(p) {
  $('#board').innerHTML = '<div class="loading" style="min-height:120px"><span class="spin"></span></div>';
  let L = []; try { L = await DW.listVStats(); } catch (e) { $('#board').innerHTML = `<div class="alert">${DW.esc(DW.friendly(e))}</div>`; return; }
  const wk = DW.weekKey(), mo = DW.today().slice(0, 7);
  const sc = v => p === 'wk' ? (v.wk === wk ? v.wkPts : 0) : p === 'mo' ? (v.mo === mo ? v.moPts : 0) : v.points;
  const R = L.map(v => ({ ...v, s: sc(v) })).filter(v => v.s > 0).sort((a, b) => b.s - a.s || b.words - a.words).slice(0, 50);
  const mine = R.findIndex(v => v.uid === user.uid);
  $('#board').innerHTML = R.length ? `<ol class="lb">${R.map((v, i) => { const t = DW.titleOf(v.words).t; return `<li class="${v.uid === user.uid ? 'me' : ''}"><span class="lb__n">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="lb__w"><b>${DW.esc(v.name)}</b><small>${t[2]} ${t[1]} · ${v.words} үг</small></span><span class="lb__p">${v.s}<small>оноо</small></span></li>`; }).join('')}</ol>${mine < 0 ? '<p class="muted" style="margin-top:12px">Та энэ жагсаалтад хараахан ороогүй байна. Өнөөдрийн чэллэнжээ хийгээрэй!</p>' : ''}` : '<div class="empty">Одоогоор оноотой хүн алга. Эхнийх нь та болоорой!</div>';
}
function drawTitles() {
  const w = MY ? MY.words : 0, c = DW.titleOf(w);
  $('#titles').innerHTML = `<div class="ttl">${DW.TITLES.map((t, i) => `<div class="${i === c.i ? 'cur' : ''} ${w >= t[0] ? 'got' : ''}"><span>${t[2]}</span><b>${t[1]}</b><small>${t[0]} үг</small></div>`).join('')}</div>
    <h4 class="t" style="margin:22px 0 10px;font-size:16px">Тэмдгүүд</h4>${DW.badgeRow(MY)}
    <p class="muted" style="margin:14px 0 0">${c.next ? `Дараагийн цол «${c.next[1]}» хүртэл ${c.next[0] - w} үг үлдсэн.` : 'Та хамгийн дээд цолтой боллоо! 👑'}</p>`;
}
// ---- Алдсан үгс ----
function drawMiss() {
  const L = Object.entries(MISS).map(([id, m]) => ({ id, ...m })).sort((a, b) => b.n - a.n || (a.at < b.at ? 1 : -1));
  $('#missN').textContent = L.length ? L.length : '';
  $('#missBox').innerHTML = L.length ? `<p class="muted" style="margin:0 0 12px">Шалгалтад алдсан үгс. Дараа нь зөв хариулбал жагсаалтаас автоматаар гарна.</p>
    <div class="vact" style="margin:0 0 14px"><button class="btn btn--accent" id="missGo">Алдсан үгээ давтах (${Math.min(10, L.filter(m => BANK.some(b => b.id === m.id)).length)})</button></div>
    <ol class="lb">${L.map(m => `<li><span class="lb__n">${m.n}×</span><span class="lb__w"><b class="kr">${DW.esc(m.kr)}</b><small>${DW.esc(m.mn)}</small></span><button class="sbtn" data-say="${DW.esc(m.kr)}" type="button">🔊</button></li>`).join('')}</ol>`
    : '<div class="empty">Алдсан үг алга. Сайн байна! 🎉</div>';
  const go = $('#missGo'); if (go) go.onclick = () => { const l = shuffle(L.map(m => BANK.find(b => b.id === m.id)).filter(Boolean)).slice(0, 10); if (!l.length) return; tab('today'); $('#vGame').classList.remove('hidden'); start(true, l); };
}
$('#missBox').addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) speak(b.dataset.say); });
await init();
drawMiss();
