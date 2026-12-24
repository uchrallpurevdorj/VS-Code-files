// Нүүр хуудасны сургалтын картуудыг админ засварласан мэдээллээр (DW.courses) байгуулна
const DW = window.DW;
await DW.ready;
const box = document.querySelector('.courses');
const IC = [
  '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>'];
const fd = d => (d || '').replace(/-/g, '.');
const dateLine = c => c.start && c.end ? `Эхлэх ${fd(c.start)} → Дуусах ${fd(c.end)}` : c.start ? `Эхлэх огноо: ${fd(c.start)}` : c.end ? `Дуусах огноо: ${fd(c.end)}` : '';
const minP = Math.min(...DW.durs().map(d => d.price));
const list = Object.entries(DW.courses).filter(([, c]) => !c.hidden && c.name);
if (box && list.length) {
  box.innerHTML = list.map(([k, c], i) => `
    <article class="course course--${'abc'[i % 3]}" style="position:relative" data-course="${DW.esc(k)}">
      ${c.pop ? '<span class="badge course__pop">Хамгийн их сонгогддог</span>' : ''}
      <div class="course__top"><span class="course__lvl">${DW.esc(c.lvl || '')}</span><span class="course__kr">${DW.esc(c.kr || '')}</span></div>
      <div class="course__body">
        <h3>${DW.esc(c.name)}</h3>
        <ul class="course__meta">${[dateLine(c), ...(c.lines || [])].filter(Boolean).map((t, j) => `<li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${IC[Math.min(j, 2)]}</svg>${DW.esc(t)}</li>`).join('')}</ul>
        <div class="course__foot"><span class="price">${DW.money(minP)}<small style="font-size:.5em;font-weight:700"> -аас</small></span><span class="seats ${c.seats <= 5 ? 'low' : ''}">${c.seats > 0 ? c.seats + ' суудал үлдсэн' : 'Суудал дүүрсэн'}</span></div>
        ${c.seats > 0 ? `<a class="btn ${c.pop ? 'btn--accent ' : ''}btn--block" href="enroll/?course=${encodeURIComponent(k)}">Бүртгүүлэх</a>` : '<a class="btn btn--ghost btn--block" href="tel:+97688043323">Суудал дүүрсэн · Утсаар лавлах</a>'}
      </div>
    </article>`).join('');
}

// Анги хуваарь (админ засдаг)
const sl = document.getElementById('shiftList');
if (sl && DW.schedule) {
  sl.innerHTML = DW.shifts().map(x => `<li><span>${DW.esc(x.name)}</span><b>${DW.esc(x.time)}</b></li>`).join('');
  const n = document.getElementById('nextShift'); if (n) n.textContent = `${DW.shifts()[0].name.replace(/ний анги$|ийн анги$| анги$/, '')} ${DW.shifts()[0].time.split(/[–-]/)[0]}`;
}
