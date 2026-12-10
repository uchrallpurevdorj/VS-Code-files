const DW = window.DW;
await DW.ready;
const ROLE = { student: 'Суралцагч', alum: 'Төгссөн', worker: 'Солонгост ажиллаж байгаа' };
try {
  const L = (await DW.listReviews(false)).slice(0, 6);
  if (L.length) {
    document.querySelector('#rhome').innerHTML = L.map(r => `<article class="rcard"><div class="rcard__h"><span class="tav">${DW.esc(DW.initials({ name: r.name }))}</span><div><b>${DW.esc(r.name)}</b><small>${DW.esc(ROLE[r.role] || '')}</small></div><span class="rstars" aria-label="${r.rating} од">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span></div><p>${DW.esc(r.text)}</p></article>`).join('');
    document.querySelector('#reviews').classList.remove('hidden');
  }
} catch (e) { console.warn('reviews', e.message || e); }
