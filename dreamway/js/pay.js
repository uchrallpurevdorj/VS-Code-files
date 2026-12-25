// Төлбөрийн хэсэг — enroll болон account хуудас хоёулаа ашиглана.
// QPay (Apps Script) асаалттай → нэхэмжлэх + банкны апп / QR + 5 сек тутам шалгана.
// DEMO → жишээ QR + "төлсөн болгох" товч. Firebase + API байхгүй → гар шилжүүлгийн заавар.
const DW = window.DW;

function pseudoQR(seed) {
  let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => (h = (h * 1103515245 + 12345) >>> 0) / 4294967296;
  let s = '<svg viewBox="0 0 21 21" shape-rendering="crispEdges" class="qrimg" aria-label="Жишээ QR"><rect width="21" height="21" fill="#fff"/>';
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
    const f = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
    if (!f && rnd() > .52) s += `<rect x="${x}" y="${y}" width="1" height="1" fill="#0F1B3D"/>`;
  }
  const fd = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#123C8C"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#123C8C"/>`;
  return s + fd(0, 0) + fd(14, 0) + fd(0, 14) + '</svg>';
}

export const halfOf = (price, balance) => Math.min(balance, Math.ceil(price / 2 / 1000) * 1000);
export const paidOf = en => en.paidAmt != null ? +en.paidAmt : (en.status === 'paid' ? +en.price : 0);

export function renderPay(box, en, onPaid) {
  const cashOk = DW.payEnabled || DW.mode === 'demo';
  const desk = matchMedia('(hover:hover) and (pointer:fine)').matches && innerWidth > 960;
  const price = +en.price, paid = paidOf(en), balance = Math.max(0, price - paid), half = halfOf(price, balance);
  let timer = null, stopped = false, gen = 0, onBack = null;
  let finished = false;
  const halt = () => { gen++; clearTimeout(timer); clearInterval(timer); if (onBack) document.removeEventListener('visibilitychange', onBack); onBack = null; };
  const done = info => { if (finished) return; finished = true; halt(); onPaid && onPaid(info || { amount: balance, balance: 0 }); };
  const stop = () => { stopped = true; halt(); };
  if (balance <= 0) { done({ amount: 0, balance: 0 }); return stop; }
  const meta = `<p class="muted" style="margin:0">${DW.esc(en.courseName)}${en.months ? ' · ' + en.months + ' сар' : ''} · код <b style="color:var(--primary)">${en.id}</b></p>`;

  // 1) Бүтнээр / 50% сонгоно
  const choose = () => {
    halt();
    box.className = 'pay';
    const first = paid === 0;
    box.innerHTML = `<span class="badge">${first ? 'Төлбөрийн хэлбэр' : 'Үлдэгдэл төлбөр'}</span>
      <div class="pay__amt">${DW.money(balance)}</div>${meta}
      ${paid ? `<p class="muted" style="margin:6px 0 0;font-size:14px">Нийт ${DW.money(price)} · төлсөн ${DW.money(paid)}</p>` : ''}
      ${en.cashAmt ? `<div class="alert alert--ok" style="margin:12px 0;text-align:left">💵 Бэлэн төлбөрийн хүсэлт илгээсэн (<b>${DW.money(en.cashAmt)}</b>). Админ баталгаажуулахыг хүлээж байна. <a href="#" data-cwait>Төлөв харах →</a></div>` : ''}
      <div class="ppick">
        <button type="button" class="ppick__b" data-part="full"><b>Бүтнээр төлөх</b><span>${DW.money(balance)}</span></button>
        ${half < balance ? `<button type="button" class="ppick__b" data-part="half"><b>50% төлөх</b><span>${DW.money(half)} · үлдэгдэл ${DW.money(balance - half)}</span></button>` : ''}
        ${cashOk ? `<button type="button" class="ppick__b" data-part="cash"><b>💵 Бэлнээр төлөх</b><span>Төвд очиж өгнө · админ баталгаажуулна</span></button>` : ''}
      </div>
      <p class="note" style="text-align:left">${first ? 'Эхний төлбөр орсноор суудал баталгаажна. Үлдэгдлийг «Миний хуудас»-наас хэзээ ч төлж болно.' : 'Үлдэгдлээ бүтнээр эсвэл хувааж төлнө.'}</p>`;
    box.querySelectorAll('[data-part]').forEach(b => b.onclick = () => b.dataset.part === 'cash' ? cash() : pay(b.dataset.part));
    const cw = box.querySelector('[data-cwait]'); if (cw) cw.onclick = e => { e.preventDefault(); sent(+en.cashAmt); };
  };

  // 1b) Бэлнээр төлөх: хүсэлт илгээнэ → админ мөнгө авсны дараа баталгаажуулна
  const cash = () => {
    box.className = 'pay';
    box.innerHTML = `<span class="badge">Бэлнээр төлөх</span><div class="pay__amt">${DW.money(balance)}</div>${meta}
      <div class="ppick">
        <button type="button" class="ppick__b" data-cp="full"><b>Бүтнээр</b><span>${DW.money(balance)}</span></button>
        ${half < balance ? `<button type="button" class="ppick__b" data-cp="half"><b>50%</b><span>${DW.money(half)} · үлдэгдэл ${DW.money(balance - half)}</span></button>` : ''}
      </div>
      <p class="note" style="text-align:left">Дүнгээ сонгоод хүсэлт илгээнэ. Дараа нь төвд очиж бэлнээр өгнө. Админ мөнгийг авсны дараа баталгаажуулмагц эрх нээгдэнэ.</p>
      <p class="note"><a href="#" data-back>← Буцах</a></p>`;
    box.querySelector('[data-back]').onclick = e => { e.preventDefault(); choose(); };
    box.querySelectorAll('[data-cp]').forEach(b => b.onclick = async () => {
      box.querySelectorAll('button').forEach(x => x.disabled = true); b.innerHTML = '<span class="spin"></span> Илгээж байна…';
      try { const r = await DW.cashReq(en.id, b.dataset.cp); if (r && r.paid) return done({ amount: 0, balance: 0 }); en.cashAmt = r.amount; sent(r.amount); }
      catch (err) { box.insertAdjacentHTML('afterbegin', `<div class="alert" style="margin-bottom:12px">${DW.esc(DW.friendly(err))}</div>`); box.querySelectorAll('button').forEach(x => x.disabled = false); }
    });
  };
  const sent = amount => {
    box.className = 'pay';
    box.innerHTML = `<span class="badge badge--success">Хүсэлт илгээгдлээ ✓</span><div class="pay__amt">${DW.money(amount)}</div>${meta}
      <p class="note" style="text-align:left">Төвд очиж <b>${DW.money(amount)}</b>-ийг бэлнээр өгнө үү${window.DREAMWAY && window.DREAMWAY.PHONE ? ` (асуух: <a href="tel:${window.DREAMWAY.PHONE.replace(/\D/g, '')}">${window.DREAMWAY.PHONE}</a>)` : ''}. Админ мөнгийг авч баталгаажуулмагц таны эрх автоматаар нээгдэнэ.</p>
      <div class="wait"><span class="spin"></span>Админ баталгаажуулахыг хүлээж байна…</div>
      <p class="note"><a href="#" data-back>← Төлбөрийн хэлбэр солих</a></p>`;
    box.querySelector('[data-back]').onclick = e => { e.preventDefault(); stop(); stopped = false; choose(); };
    clearInterval(timer);
    timer = setInterval(async () => {
      if (!document.body.contains(box)) return stop();
      try { const l = await DW.myEnrollments(en.uid); const c = l.find(x => x.id === en.id); if (c && paidOf(c) > paid) done({ amount: paidOf(c) - paid, balance: Math.max(0, price - paidOf(c)) }); } catch (e) { console.warn(e); }
    }, 10000);
  };

  // 2) Нэхэмжлэх / QR
  const pay = part => {
    halt(); const g = gen;
    const amount = part === 'half' ? half : balance, rest = balance - amount;
    const head = `<span class="badge">${part === 'half' ? '50% төлбөр' : 'Бүтэн төлбөр'}</span><div class="pay__amt">${DW.money(amount)}</div>${meta}
      ${rest > 0 ? `<p class="muted" style="margin:6px 0 0;font-size:14px">Үлдэгдэл ${DW.money(rest)} дараа төлнө</p>` : ''}`;
    const back = `<p class="note"><a href="#" data-back>← Төлбөрийн хэлбэр солих</a></p>`;
    const wire = () => { const a = box.querySelector('[data-back]'); if (a) a.onclick = e => { e.preventDefault(); stop(); stopped = false; choose(); }; };
    if (DW.payEnabled) {
      box.className = 'pay' + (desk ? ' desk' : '');
      box.innerHTML = head + '<div class="wait" style="margin-top:20px"><span class="spin"></span>Нэхэмжлэх үүсгэж байна…</div>';
      DW.api({ action: 'invoice', id: en.id, part }).then(r => {
        if (stopped || g !== gen) return;
        if (r.paid) return done({ amount: r.amount || amount, balance: r.balance || 0 });
        const q = r.qpay || {};
        box.innerHTML = head +
          (desk ? `<img class="qrimg qp" src="data:image/png;base64,${q.qr_image}" alt="QPay QR">
            <p class="muted" style="font-size:14px">1. Банкны аппаа нээнэ → 2. QR уншуулна → 3. Төлнө</p>`
                : `<div class="banks">${(q.urls || []).map(u => `<a href="${DW.esc(u.link)}"><img src="${DW.esc(u.logo)}" alt="" loading="lazy">${DW.esc(u.name)}</a>`).join('')}</div>`) +
          `<div class="wait"><span class="spin"></span>Төлбөр хүлээж байна…</div>
           <p class="note">Төлбөр ормогц автоматаар баталгаажиж, имэйлээр мэдэгдэнэ.</p>` + back;
        wire();
        // Эхний 3 минут 5 сек тутам, дараа нь 15 сек тутам; ~18 минутын дараа гараар шалгана (квот хэмнэнэ)
        let n = 0, busy = false;
        const check = async () => {
          if (g !== gen || busy) return;
          if (!document.body.contains(box)) return stop();
          busy = true; clearTimeout(timer);
          try {
            const c = await DW.api({ action: 'check', id: en.id });
            // Callback түрүүлж бүртгэсэн бол paid=false ч үлдэгдэл буурсан байна
            const left = c.balance != null ? +c.balance : balance;
            if (g === gen && (c.paid || left < balance)) return done({ amount: balance - left || c.amount || amount, balance: left });
          } catch (e) { console.warn(e); } finally { busy = false; }
          if (g !== gen) return;
          if (++n < 96) timer = setTimeout(check, n < 36 ? 5000 : 15000);
          else {
            const w = box.querySelector('.wait');
            if (w) { w.innerHTML = '<button type="button" class="sbtn" data-again>Төлбөрөө шалгах</button>'; w.querySelector('button').onclick = () => { n = 0; w.innerHTML = '<span class="spin"></span>Төлбөр хүлээж байна…'; check(); }; }
          }
        };
        // Банкны аппаас буцаж ирэнгүүт шууд шалгана
        onBack = () => { if (!document.hidden) check(); };
        document.addEventListener('visibilitychange', onBack);
        timer = setTimeout(check, 5000);
      }).catch(e => {
        if (stopped || g !== gen) return;
        box.innerHTML = head + `<div class="alert" style="margin-top:16px">QPay түр ажиллахгүй байна. ${DW.esc(DW.friendly(e))}</div>
          <p class="muted">Бүртгэлийн кодоо хэлээд <a href="tel:${(window.DREAMWAY.PHONE || '').replace(/\D/g, '')}">${window.DREAMWAY.PHONE}</a> дугаарт залгана уу.</p>` + back;
        wire();
      });
    } else if (DW.mode === 'demo') {
      box.className = 'pay';
      box.innerHTML = head + pseudoQR(en.id + amount) +
        `<p class="muted" style="font-size:14px;margin:0 0 14px">Банкны аппаар QR уншуулж төлнө.</p>
         <button class="btn btn--accent" type="button" id="demoPay">Demo: төлбөр төлөх</button>
         <p class="note">Demo горим — бодит мөнгө төлөгдөхгүй. QPay холбогдоход энэ товч алга болж, банкны апп / QR гарна.</p>` + back;
      wire();
      box.querySelector('#demoPay').onclick = async e => {
        e.target.disabled = true; e.target.innerHTML = '<span class="spin" style="border-top-color:#fff"></span> Шалгаж байна…';
        await new Promise(r => setTimeout(r, 1000)); await DW.addPayment(en.id, amount); done({ amount, balance: rest });
      };
    } else {
      box.className = 'pay';
      box.innerHTML = head + `<p class="note" style="text-align:left">Онлайн төлбөр удахгүй нэмэгдэнэ. Одоогоор бүртгэлийн кодоо хэлээд
        <a href="tel:${(window.DREAMWAY.PHONE || '').replace(/\D/g, '')}"><b>${window.DREAMWAY.PHONE}</b></a> дугаарт залгаж төлбөрөө тохиролцоно уу.
        Төлбөр орсны дараа таны хуудсанд «Төлөгдсөн ✓» болно.</p>`;
    }
  };

  if (half < balance || cashOk) choose(); else pay('full');
  return stop;
}
