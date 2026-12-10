// Онлайн тест: «Дасгал» (10 асуулт) ба «EPS жишиг» (20 уншлага + 20 сонсгол, 50 мин, 200 оноо).
// Асуултыг админ самбараас нэмнэ (Firestore «questions»). Сан хоосон бол js/seed-questions.js ашиглана.
const DW = window.DW;
const SEC = DW.SECTIONS || { reading: 'Уншлага', listening: 'Сонсгол' };
const $ = s => document.querySelector(s);
const HANGUL = /[가-힣ㄱ-ㆎ]/;
const MODES = {
  practice: { name: 'Дасгал тест', n: 10, sec: 600, lead: 'Уншлага, сонсголын 10 асуулт · 10 минут. Дуусаад оноо, зөв хариултаа шууд харна.' },
  eps: { name: 'EPS-TOPIK жишиг шалгалт', n: 40, sec: 3000, lead: 'Эхлээд 20 уншлага, дараа нь 20 сонсгол · 50 минут · 200 оноо. Сонсголын асуултыг 2 хүртэл удаа сонсоно.' },
};
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

let BANK = [];
try { await DW.ready; if (DW.listQuestions) BANK = await DW.listQuestions(false); } catch (e) { console.warn('questions', e); }
if (!BANK.length) BANK = (window.DW_QSEED || []).map((q, i) => ({ ...q, id: 'seed' + i }));
const R = BANK.filter(q => q.section === 'reading'), L = BANK.filter(q => q.section === 'listening');

let mode = null, Q = [], ans = [], plays = [], cur = 0, left = 0, timerId = null, done = false;

// ---- Горим сонгох ----
$('#tLoading').remove();
document.querySelectorAll('.mode').forEach(b => { b.classList.remove('hidden'); b.onclick = () => start(b.dataset.mode); });
if (!R.length && !L.length) $('#start').innerHTML = '<div class="panel empty"><b>Асуулт алга байна</b><p class="muted">Удахгүй нэмэгдэнэ.</p></div>';

function pick(m) {
  // Асуулт бүрийн хариултын байрыг холино
  const prep = q => { const o = q.options.map((t, i) => ({ t, ok: i === +q.answer })); shuffle(o); return { ...q, o: o.map(x => x.t), a: o.findIndex(x => x.ok) }; };
  if (m === 'eps') return [...shuffle([...R]).slice(0, 20), ...shuffle([...L]).slice(0, 20)].map(prep);
  const nl = Math.min(L.length, 4), nr = Math.min(R.length, 10 - nl);
  return [...shuffle([...R]).slice(0, nr), ...shuffle([...L]).slice(0, 10 - nr)].map(prep);
}

function start(m) {
  mode = m; Q = pick(m); ans = Array(Q.length).fill(null); plays = Array(Q.length).fill(0); cur = 0; done = false;
  $('#tTitle').textContent = MODES[m].name; $('#tLead').textContent = MODES[m].lead;
  $('#start').classList.add('hidden'); $('#rPanel').classList.add('hidden');
  $('#qPanel').classList.remove('hidden'); $('#aside').classList.remove('hidden'); $('#finish').classList.remove('hidden');
  const grid = $('#grid'); grid.innerHTML = '';
  Q.forEach((q, i) => { const b = document.createElement('button'); b.textContent = i + 1; b.setAttribute('aria-label', `Асуулт ${i + 1}`); b.onclick = () => { if (!done) go(i); }; grid.appendChild(b); });
  const nr = Q.filter(q => q.section === 'reading').length;
  $('#secs').innerHTML = m === 'eps' ? `<span>1–${nr}: Уншлага</span><span>${nr + 1}–${Q.length}: Сонсгол</span>` : '';
  $('#ringFg').style.strokeDashoffset = 465;
  startTimer(); render(); scrollTo({ top: 0 });
}

// ---- Сонсгол: хөтчийн солонгос дуу хоолой эсвэл аудио файл ----
let audio = null;
const koVoice = () => (speechSynthesis.getVoices() || []).find(v => /^ko/i.test(v.lang));
if ('speechSynthesis' in window) speechSynthesis.getVoices();
function speak(q) {
  stopAudio();
  if (q.audioUrl) { audio = new Audio(q.audioUrl); audio.play().catch(() => {}); return true; }
  if (!('speechSynthesis' in window)) return false;
  // «가:/나:» тэмдэглэгээг уншуулахгүй
  const u = new SpeechSynthesisUtterance(String(q.box).replace(/[가나]\s*:/g, ' ')); u.lang = 'ko-KR'; u.rate = .85;
  const v = koVoice(); if (v) u.voice = v;
  speechSynthesis.speak(u); return true;
}
function stopAudio() { if (audio) { audio.pause(); audio = null; } if ('speechSynthesis' in window) speechSynthesis.cancel(); }

function render() {
  const q = Q[cur], isL = q.section === 'listening', limit = mode === 'eps' ? 2 : 99;
  $('#qCount').textContent = `Асуулт ${cur + 1} / ${Q.length}${mode === 'eps' ? ' · ' + SEC[q.section] : ''}`;
  $('#prog').style.width = `${(ans.filter(a => a !== null).length / Q.length) * 100}%`;
  const kr = HANGUL.test(q.o.join(''));
  const box = isL
    ? `<div class="tq__box tq__listen"><button class="play" id="play" ${plays[cur] >= limit ? 'disabled' : ''}><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></button>
       <span>${plays[cur] >= limit ? 'Сонсох эрх дууссан' : plays[cur] ? 'Дахин сонсох' : 'Сонсох'}${mode === 'eps' ? ` <small>(${Math.max(0, limit - plays[cur])} удаа үлдсэн)</small>` : ''}</span></div>`
    : q.box ? `<div class="tq__box${q.box.length > 12 ? ' sm' : ''}">${DW.esc(q.box)}</div>` : '';
  $('#qBody').innerHTML = `
    <span class="tq__type">${isL ? '🎧 ' : ''}${DW.esc(q.topic || SEC[q.section])}</span>
    <p class="tq__q">${DW.esc(q.prompt)}</p>${box}
    <div class="opts">${q.o.map((o, i) => `<button class="opt${ans[cur] === i ? ' sel' : ''}" data-i="${i}"><i>${i + 1}</i><span class="${kr ? 'kr' : ''}">${DW.esc(o)}</span></button>`).join('')}</div>`;
  document.querySelectorAll('#qBody .opt').forEach(b => b.onclick = () => { ans[cur] = +b.dataset.i; render(); if (cur < Q.length - 1) setTimeout(() => go(cur + 1), 260); });
  const pb = $('#play');
  if (pb) pb.onclick = () => {
    if (plays[cur] >= limit) return;
    if (!speak(q)) { $('#qBody .tq__listen span').innerHTML = `Таны хөтөч дуу тоглуулж чадахгүй байна. Текст: <b class="kr">${DW.esc(q.box)}</b>`; return; }
    plays[cur]++; const c = cur; setTimeout(() => { if (cur === c && !done) render(); }, 400);
  };
  [...$('#grid').children].forEach((b, i) => { b.className = (ans[i] !== null ? 'done ' : '') + (i === cur ? 'cur' : ''); });
  $('#prev').disabled = cur === 0; $('#prev').style.opacity = cur === 0 ? .4 : 1;
  $('#next').textContent = cur === Q.length - 1 ? 'Дуусгах ✓' : 'Дараах →';
}
function go(i) { const n = Math.max(0, Math.min(Q.length - 1, i)); if (n !== cur) stopAudio(); cur = n; render(); }
$('#prev').onclick = () => go(cur - 1);
$('#next').onclick = () => cur === Q.length - 1 ? finish() : go(cur + 1);
$('#finish').onclick = () => finish();

const fmt = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
function tick() { left--; $('#tLeft').textContent = fmt(left); $('#timer').classList.toggle('warn', left <= 60); if (left <= 0) finish(true); }
function startTimer() { clearInterval(timerId); left = MODES[mode].sec; $('#tLeft').textContent = fmt(left); $('#timer').classList.remove('warn'); timerId = setInterval(tick, 1000); }

function finish(timeout) {
  const unanswered = ans.filter(a => a === null).length;
  if (!timeout && unanswered && !confirmFinish(unanswered)) return;
  done = true; clearInterval(timerId); stopAudio();
  const score = Q.reduce((s, q, i) => s + (ans[i] === q.a ? 1 : 0), 0), pct = score / Q.length;
  $('#qPanel').classList.add('hidden'); $('#rPanel').classList.remove('hidden');
  $('#score').textContent = `${score}/${Q.length}`;
  const secScore = sec => { const idx = Q.map((q, i) => q.section === sec ? i : -1).filter(i => i >= 0); return [idx.filter(i => ans[i] === Q[i].a).length, idx.length]; };
  if (mode === 'eps') {
    const pts = Math.round(pct * 200), [r1, r2] = secScore('reading'), [l1, l2] = secScore('listening');
    $('#pts').innerHTML = `${pts} / 200 оноо<br><span>Уншлага ${r1}/${r2} · Сонсгол ${l1}/${l2}</span>`;
  } else $('#pts').textContent = '';
  requestAnimationFrame(() => requestAnimationFrame(() => { $('#ringFg').style.strokeDashoffset = 465 - 465 * pct; }));
  const [title, text] = pct >= .85 ? ['Гайхалтай!', 'Та суурь мэдлэг сайтай байна. Шалгалтын эрчимжүүлсэн сургалтаар бүрэн бэлтгээрэй.']
    : pct >= .55 ? ['Сайн байна!', 'Суурь бий. Эрчимжүүлсэн эсвэл онлайн хосолсон сургалт танд тохирно.']
    : ['Эхлэл сайн байна!', 'Анхан шатны сургалтаар цагаан толгойноос эхлээд алхам алхмаар ахиулъя.'];
  $('#rTitle').textContent = (timeout ? 'Хугацаа дууслаа. ' : '') + title; $('#rText').textContent = text;
  $('#review').innerHTML = Q.map((q, i) => {
    const ok = ans[i] === q.a, kr = HANGUL.test(q.o.join(''));
    const head = q.box ? `<b class="kr">${q.section === 'listening' ? '🎧 ' : ''}${DW.esc(q.box)}</b>` : `<b>${DW.esc(q.prompt)}</b>`;
    return `<div><span class="tick" style="background:${ok ? 'var(--success)' : 'var(--accent)'}">${ok ? '✓' : '✕'}</span><span>${i + 1}. ${head} — зөв хариулт: <b class="${kr ? 'kr' : ''}">${DW.esc(q.o[q.a])}</b>`
      + (!ok && ans[i] !== null ? `<br><span class="muted">Таны хариулт: ${DW.esc(q.o[ans[i]])}</span>` : '') + (ans[i] === null ? '<br><span class="muted">Хариулаагүй</span>' : '')
      + (q.explain ? `<br><span class="muted">💡 ${DW.esc(q.explain)}</span>` : '') + '</span></div>';
  }).join('');
  [...$('#grid').children].forEach((b, i) => { b.className = ans[i] === Q[i].a ? 'r-ok' : 'r-no'; });
  $('#finish').classList.add('hidden');
  saveResult(score);
  scrollTo({ top: 0, behavior: 'smooth' });
}
async function saveResult(score) {
  const m = $('#saveMsg'); m.textContent = '';
  if (DW.user && DW.user.verified === false) m.innerHTML = '<a href="../login/?verify=1"><b>Имэйлээ баталгаажуулж</b></a> оноогоо хадгалаарай.';
  else if (DW.user && DW.saveTest) {
    // Асуулт бүрийн хариу + тайлбарыг хамт хадгална (миний хуудсанд дэлгэрэнгүй харагдана)
    const cut = (v, n) => String(v || '').slice(0, n);
    const qs = Q.map((q, i) => ({ s: q.section, t: cut(q.topic, 60), p: cut(q.prompt, 200), b: cut(q.box, 120), o: q.o.map(x => cut(x, 80)), a: q.a, y: ans[i] === null ? -1 : ans[i], e: cut(q.explain, 300) }));
    try { await DW.saveTest(DW.user.uid, { score, total: Q.length, mode, qs }); m.innerHTML = 'Оноо таны хуудсанд хадгалагдлаа ✓ <a href="../account/">Миний хуудас →</a>'; }
    catch (e) { m.textContent = 'Оноо хадгалж чадсангүй: ' + DW.friendly(e); }
  } else m.innerHTML = '<a href="../login/?next=' + encodeURIComponent(location.pathname) + '"><b>Нэвтэрч</b></a> оноогоо хадгалж, ахицаа хянаарай.';
}
function confirmFinish(n) {
  const btn = $('#finish');
  if (btn.dataset.confirm) return true;
  btn.dataset.confirm = '1'; btn.textContent = `${n} асуулт үлдсэн. Дахин дарж дуусгах`;
  setTimeout(() => { delete btn.dataset.confirm; btn.textContent = 'Тест дуусгах'; }, 4000);
  return false;
}
$('#again').onclick = () => {
  stopAudio(); $('#rPanel').classList.add('hidden'); $('#aside').classList.add('hidden'); $('#start').classList.remove('hidden');
  $('#tTitle').textContent = 'Онлайн тест'; $('#tLead').textContent = 'Уншлага, сонсголын асуултууд. Дуусаад оноо, зөв хариултаа шууд харна.';
  scrollTo({ top: 0 });
};
const pm = new URLSearchParams(location.search).get('mode');
if (MODES[pm] && (R.length || L.length)) start(pm);
