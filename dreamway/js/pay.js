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

export function renderPay(box, en, onPaid) {
  const desk = matchMedia('(hover:hover) and (pointer:fine)').matches && innerWidth > 960;
  const amt = DW.money(en.price);
  const head = `<span class="badge">Бүтэн төлбөр</span><div class="pay__amt">${amt}</div>
    <p class="muted" style="margin:0">${DW.esc(en.courseName)} · код <b style="color:var(--primary)">${en.id}</b></p>`;
  let timer = null;
  const done = () => { clearInterval(timer); onPaid && onPaid(); };

  if (DW.payEnabled) {
    box.className = 'pay' + (desk ? ' desk' : '');
    box.innerHTML = head + '<div class="wait" style="margin-top:20px"><span class="spin"></span>Нэхэмжлэх үүсгэж байна…</div>';
    DW.api({ action: 'invoice', id: en.id }).then(r => {
      if (r.paid) return done();
      const q = r.qpay || {};
      box.innerHTML = head +
        (desk ? `<img class="qrimg qp" src="data:image/png;base64,${q.qr_image}" alt="QPay QR">
          <p class="muted" style="font-size:14px">1. Банкны аппаа нээнэ → 2. QR уншуулна → 3. Төлнө</p>`
              : `<div class="banks">${(q.urls || []).map(u => `<a href="${DW.esc(u.link)}"><img src="${DW.esc(u.logo)}" alt="" loading="lazy">${DW.esc(u.name)}</a>`).join('')}</div>`) +
        `<div class="wait"><span class="spin"></span>Төлбөр хүлээж байна…</div>
         <p class="note">Төлбөр ормогц автоматаар баталгаажиж, имэйлээр мэдэгдэнэ.</p>`;
      timer = setInterval(async () => {
        if (!document.body.contains(box)) return clearInterval(timer);
        try { const c = await DW.api({ action: 'check', id: en.id }); if (c.paid) done(); } catch (e) { console.warn(e); }
      }, 5000);
    }).catch(e => {
      box.innerHTML = head + `<div class="alert" style="margin-top:16px">QPay түр ажиллахгүй байна. ${DW.esc(DW.friendly(e))}</div>
        <p class="muted">Бүртгэлийн кодоо хэлээд <a href="tel:${(window.DREAMWAY.PHONE || '').replace(/\D/g, '')}">${window.DREAMWAY.PHONE}</a> дугаарт залгана уу.</p>`;
    });
  } else if (DW.mode === 'demo') {
    box.className = 'pay';
    box.innerHTML = head + pseudoQR(en.id) +
      `<p class="muted" style="font-size:14px;margin:0 0 14px">Банкны аппаар QR уншуулж төлнө.</p>
       <button class="btn btn--accent" type="button" id="demoPay">Demo: төлбөр төлөх</button>
       <p class="note">Demo горим — бодит мөнгө төлөгдөхгүй. QPay холбогдоход энэ товч алга болж, банкны апп / QR гарна.</p>`;
    box.querySelector('#demoPay').onclick = async e => {
      e.target.disabled = true; e.target.innerHTML = '<span class="spin" style="border-top-color:#fff"></span> Шалгаж байна…';
      await new Promise(r => setTimeout(r, 1200)); await DW.setPaid(en.id, true); done();
    };
  } else {
    box.className = 'pay';
    box.innerHTML = head + `<p class="note" style="text-align:left">Онлайн төлбөр удахгүй нэмэгдэнэ. Одоогоор бүртгэлийн кодоо хэлээд
      <a href="tel:${(window.DREAMWAY.PHONE || '').replace(/\D/g, '')}"><b>${window.DREAMWAY.PHONE}</b></a> дугаарт залгаж төлбөрөө тохиролцоно уу.
      Төлбөр орсны дараа таны хуудсанд «Төлөгдсөн ✓» болно.</p>`;
  }
  return () => clearInterval(timer);
}
