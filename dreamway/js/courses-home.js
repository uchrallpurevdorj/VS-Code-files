// Нүүр хуудасны сургалтын картуудыг админ засварласан мэдээллээр (DW.courses) шинэчилнэ
const DW = window.DW;
await DW.ready;
document.querySelectorAll('.courses .course[data-course]').forEach(card => {
  const c = DW.courses[card.dataset.course]; if (!c) return;
  const set = (sel, v) => { const el = card.querySelector(sel); if (el && v != null && v !== '') el.textContent = v; };
  set('.course__lvl', c.lvl); set('.course__kr', c.kr); set('.course__body h3', c.name); set('.price', DW.money(c.price));
  card.querySelectorAll('.course__meta li').forEach((li, i) => {
    const t = (c.lines || [])[i];
    if (t) { const n = [...li.childNodes].reverse().find(x => x.nodeType === 3); n ? (n.textContent = t) : li.append(t); }
    li.classList.toggle('hidden', !t);
  });
  const s = card.querySelector('.seats');
  if (s) { s.textContent = c.seats > 0 ? `${c.seats} суудал үлдсэн` : 'Суудал дүүрсэн'; s.classList.toggle('low', c.seats <= 5); }
  let pop = card.querySelector('.course__pop');
  if (c.pop && !pop) { pop = document.createElement('span'); pop.className = 'badge course__pop'; pop.textContent = 'Хамгийн их сонгогддог'; card.prepend(pop); card.style.position = 'relative'; }
  if (pop) pop.classList.toggle('hidden', !c.pop);
});
