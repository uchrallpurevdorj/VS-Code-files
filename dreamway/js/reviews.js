// Сэтгэгдлийн хуудас: нийтлэгдсэн сэтгэгдлүүд + сэтгэгдэл бичих
const DW = window.DW;
const $ = s => document.querySelector(s);
await DW.ready;
const ROLE = { student: 'Суралцагч', alum: 'Төгссөн', worker: 'Солонгост ажиллаж байгаа' };
DW.reviewCard = r => `<article class="rcard"><div class="rcard__h"><span class="tav">${DW.esc(DW.initials({ name: r.name }))}</span><div><b>${DW.esc(r.name)}</b><small>${DW.esc(ROLE[r.role] || '')}</small></div><span class="rstars" aria-label="${r.rating} од">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span></div><p>${DW.esc(r.text)}</p></article>`;
let rating = 5;
const stars = $('#rstars');
const drawStars = () => { stars.innerHTML = [1, 2, 3, 4, 5].map(i => `<button type="button" class="${i <= rating ? 'on' : ''}" data-r="${i}" role="radio" aria-checked="${i === rating}" aria-label="${i} од">★</button>`).join(''); };
stars.onclick = e => { const b = e.target.closest('[data-r]'); if (b) { rating = +b.dataset.r; drawStars(); } };
drawStars();
async function list() {
  const L = await DW.listReviews(false);
  $('#rlist').innerHTML = L.length ? L.map(DW.reviewCard).join('') : '<div class="empty">Одоогоор нийтлэгдсэн сэтгэгдэл алга. Эхний сэтгэгдлийг та үлдээгээрэй!</div>';
}
await list().catch(e => { $('#rlist').innerHTML = `<div class="alert">${DW.esc(DW.friendly(e))}</div>`; });
const u = DW.user;
if (!u || u.verified === false) { $('#rout').classList.remove('hidden'); }
else {
  $('#rin').classList.remove('hidden');
  const mine = await DW.myReview(u.uid).catch(() => null);
  $('#rname').value = (mine && mine.name) || u.name || '';
  if (mine) { $('#rrole').value = mine.role; $('#rtext').value = mine.text; rating = mine.rating; drawStars();
    const st = { pending: 'Таны сэтгэгдэл шалгагдаж байна.', approved: 'Таны сэтгэгдэл нийтлэгдсэн ✓ Засвал дахин шалгагдана.', hidden: 'Таны сэтгэгдэл нийтлэгдээгүй байна.' }[mine.status];
    $('#rmsg').textContent = st; $('#rmsg').style.color = mine.status === 'approved' ? 'var(--success)' : ''; $('#rmsg').classList.remove('hidden'); $('#rsave').textContent = 'Шинэчлэх'; }
  $('#rform').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#rname').value.trim(), text = $('#rtext').value.trim();
    $('#f-rname').classList.toggle('err', !name); $('#f-rtext').classList.toggle('err', text.length < 10);
    if (!name || text.length < 10) return;
    const b = $('#rsave'); b.disabled = true; const m = $('#rmsg');
    try { await DW.saveReview(u.uid, { name, role: $('#rrole').value, rating, text }); m.textContent = 'Баярлалаа! Админ шалгасны дараа нийтлэгдэнэ.'; m.style.color = 'var(--success)'; m.classList.remove('hidden'); b.textContent = 'Шинэчлэх'; }
    catch (err) { m.textContent = DW.friendly(err); m.style.color = ''; m.classList.remove('hidden'); }
    b.disabled = false;
  });
}
