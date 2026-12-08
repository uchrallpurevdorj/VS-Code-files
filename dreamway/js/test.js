(() => {
  const Q = [
    { t: 'Үгийн сан', box: '사과', q: 'Энэ үг юу гэсэн утгатай вэ?', o: ['Алим', 'Улаан лооль', 'Талх', 'Сүү'], a: 0 },
    { t: 'Үгийн сан', box: '병원', q: 'Энэ үг юу гэсэн утгатай вэ?', o: ['Сургууль', 'Эмнэлэг', 'Банк', 'Дэлгүүр'], a: 1 },
    { t: 'Мэндчилгээ', box: '안녕하세요', q: 'Энэ хэллэг юу гэсэн утгатай вэ?', o: ['Баяртай', 'Уучлаарай', 'Сайн байна уу', 'Баярлалаа'], a: 2 },
    { t: 'Ажлын байр', box: '공장', q: 'Энэ үг юу гэсэн утгатай вэ?', o: ['Үйлдвэр', 'Оффис', 'Гал тогоо', 'Агуулах'], a: 0 },
    { t: 'Үйл үг', box: 'Ажиллах', mn: true, q: 'Солонгосоор аль нь вэ?', o: ['일하다', '먹다', '자다', '가다'], a: 0, kr: true },
    { t: 'Өгүүлбэр', box: '저는 몽골 ___ 입니다.', sm: true, q: 'Хоосон зайд тохирох үгийг сонгоно уу.', o: ['사람', '학교', '물', '시간'], a: 0, kr: true },
    { t: 'Мэндчилгээ', box: '감사합니다', q: 'Энэ хэллэг юу гэсэн утгатай вэ?', o: ['Баярлалаа', 'Сайн уу', 'Уучлаарай', 'Баяртай'], a: 0 },
    { t: 'Өдөр', box: '월요일', q: 'Энэ аль гараг вэ?', o: ['Ням гараг', 'Даваа гараг', 'Мягмар гараг', 'Баасан гараг'], a: 1 },
    { t: 'Тэмдэглэгээ', box: '금연', q: 'Ажлын байранд энэ тэмдэглэгээ юу гэсэн утгатай вэ?', o: ['Тамхи татахыг хориглоно', 'Гарц', 'Орох хаалга', 'Яаралтай гарц'], a: 0 },
    { t: 'Цаг', box: '세 시 삼십 분', sm: true, q: 'Хэдэн цаг вэ?', o: ['3:30', '3:13', '13:30', '4:30'], a: 0 }
  ];
  // shuffle options so the right answer isn't always in the same slot
  Q.forEach(q => {
    const right = q.o[q.a];
    for (let i = q.o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q.o[i], q.o[j]] = [q.o[j], q.o[i]]; }
    q.a = q.o.indexOf(right);
  });
  const $ = s => document.querySelector(s);
  const ans = Array(Q.length).fill(null);
  let cur = 0, left = 600, timerId = null, done = false;

  const grid = $('#grid');
  Q.forEach((_, i) => { const b = document.createElement('button'); b.textContent = i + 1; b.setAttribute('aria-label', `Асуулт ${i + 1}`); b.onclick = () => { if (!done) go(i); }; grid.appendChild(b); });

  function render() {
    const q = Q[cur];
    $('#qCount').textContent = `Асуулт ${cur + 1} / ${Q.length}`;
    $('#prog').style.width = `${(ans.filter(a => a !== null).length / Q.length) * 100}%`;
    $('#qBody').innerHTML = `
      <span class="tq__type">${q.t}</span>
      <p class="tq__q">${q.q}</p>
      <div class="tq__box${q.sm ? ' sm' : ''}"${q.mn ? ' style="font-family:var(--font);font-weight:900"' : ''}>${q.box}</div>
      <div class="opts">${q.o.map((o, i) => `<button class="opt${ans[cur] === i ? ' ok' : ''}" data-i="${i}" style="${ans[cur] === i ? 'border-color:var(--primary);background:var(--subtle)' : ''}"><i>${i + 1}</i><span class="${q.kr ? 'kr' : ''}">${o}</span></button>`).join('')}</div>`;
    document.querySelectorAll('#qBody .opt').forEach(b => b.onclick = () => { ans[cur] = +b.dataset.i; render(); if (cur < Q.length - 1) setTimeout(() => go(cur + 1), 260); });
    [...grid.children].forEach((b, i) => { b.className = (ans[i] !== null ? 'done ' : '') + (i === cur ? 'cur' : ''); });
    $('#prev').disabled = cur === 0; $('#prev').style.opacity = cur === 0 ? .4 : 1;
    $('#next').textContent = cur === Q.length - 1 ? 'Дуусгах ✓' : 'Дараах →';
  }
  function go(i) { cur = Math.max(0, Math.min(Q.length - 1, i)); render(); }
  $('#prev').onclick = () => go(cur - 1);
  $('#next').onclick = () => cur === Q.length - 1 ? finish() : go(cur + 1);
  $('#finish').onclick = () => finish();

  function tick() {
    left--; const m = Math.floor(left / 60), s = left % 60;
    $('#tLeft').textContent = `${m}:${String(s).padStart(2, '0')}`;
    $('#timer').classList.toggle('warn', left <= 60);
    if (left <= 0) finish(true);
  }
  function startTimer() { clearInterval(timerId); left = 600; $('#tLeft').textContent = '10:00'; $('#timer').classList.remove('warn'); timerId = setInterval(tick, 1000); }

  function finish(timeout) {
    const unanswered = ans.filter(a => a === null).length;
    if (!timeout && unanswered && !confirmFinish(unanswered)) return;
    done = true; clearInterval(timerId);
    const score = Q.reduce((s, q, i) => s + (ans[i] === q.a ? 1 : 0), 0);
    $('#qPanel').classList.add('hidden'); $('#rPanel').classList.remove('hidden');
    $('#score').textContent = `${score}/${Q.length}`;
    requestAnimationFrame(() => requestAnimationFrame(() => { $('#ringFg').style.strokeDashoffset = 465 - 465 * score / Q.length; }));
    const [title, text] = score >= 9 ? ['Гайхалтай!', 'Та суурь мэдлэг сайтай байна. Шалгалтын эрчимжүүлсэн сургалтаар бүрэн бэлтгээрэй.']
      : score >= 6 ? ['Сайн байна!', 'Суурь бий. Эрчимжүүлсэн эсвэл онлайн хосолсон сургалт танд тохирно.']
      : ['Эхлэл сайн байна!', 'Анхан шатны сургалтаар цагаан толгойноос эхлээд алхам алхмаар ахиулъя.'];
    $('#rTitle').textContent = (timeout ? 'Хугацаа дууслаа. ' : '') + title; $('#rText').textContent = text;
    $('#review').innerHTML = Q.map((q, i) => { const ok = ans[i] === q.a;
      return `<div><span class="tick" style="background:${ok ? 'var(--success)' : 'var(--accent)'}">${ok ? '✓' : '✕'}</span><span><b class="kr">${q.mn ? q.box : q.box}</b> — зөв хариулт: <b class="${q.kr ? 'kr' : ''}">${q.o[q.a]}</b>${!ok && ans[i] !== null ? `<br><span class="muted">Таны хариулт: ${q.o[ans[i]]}</span>` : ''}${ans[i] === null ? '<br><span class="muted">Хариулаагүй</span>' : ''}</span></div>`; }).join('');
    [...grid.children].forEach((b, i) => { b.className = ans[i] === Q[i].a ? 'r-ok' : 'r-no'; });
    $('#finish').classList.add('hidden');
    saveResult(score);
    scrollTo({ top: 0, behavior: 'smooth' });
  }
  async function saveResult(score) {
    const m = $('#saveMsg'); if (!m) return;
    m.textContent = '';
    if (!window.DW) return;
    await DW.ready;
    if (DW.user) {
      try { await DW.saveTest(DW.user.uid, { score, total: Q.length }); m.innerHTML = 'Оноо таны хуудсанд хадгалагдлаа ✓ <a href="../account/">Миний хуудас →</a>'; }
      catch (e) { m.textContent = 'Оноо хадгалж чадсангүй: ' + DW.friendly(e); }
    } else {
      m.innerHTML = '<a href="../login/?next=' + encodeURIComponent(location.pathname) + '"><b>Нэвтэрч</b></a> оноогоо хадгалж, ахицаа хянаарай.';
    }
  }
  function confirmFinish(n) {
    const btn = $('#finish');
    if (btn.dataset.confirm) return true;
    btn.dataset.confirm = '1'; btn.textContent = `${n} асуулт үлдсэн. Дахин дарж дуусгах`;
    setTimeout(() => { delete btn.dataset.confirm; btn.textContent = 'Тест дуусгах'; }, 4000);
    return false;
  }
  $('#again').onclick = () => {
    ans.fill(null); done = false; cur = 0;
    $('#rPanel').classList.add('hidden'); $('#qPanel').classList.remove('hidden'); $('#finish').classList.remove('hidden');
    $('#ringFg').style.strokeDashoffset = 465; render(); startTimer();
  };
  render(); startTimer();
})();
