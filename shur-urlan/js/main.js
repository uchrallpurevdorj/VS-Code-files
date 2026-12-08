(() => {
const { FB, priceOf, fromPrice, money, PRODUCTS, t, img, prod, sizesOf, esc, cart, toast, applyLang, initChrome, hooks, S, $, $$ } = SU;
let cur = null, size = null;

function render() {
  $('#grid').innerHTML = PRODUCTS.map(p => `<button class="card rv" data-id="${p.id}" data-cat="${p.cat}">
    <div class="ph">${p.imgs.slice(0, 2).map(i => `<img src="${img(i)}" alt="${esc(p[S.lang][0])}" loading="lazy">`).join('')}<span class="tag">${t('cats')[p.cat]}</span></div>
    <div class="meta"><span><h3>${esc(p[S.lang][0])}</h3><em class="price">${money(fromPrice(p))}${p.prices ? t('from') : ''}</em></span><span class="more">${t('more')} →</span></div></button>`).join('');
  $$('.card').forEach(c => c.addEventListener('click', () => openP(c.dataset.id)));
  filter($('.chip.on').dataset.f, true);
}
function filter(f, quiet) {
  $$('.chip').forEach(c => c.classList.toggle('on', c.dataset.f === f));
  $$('.card').forEach(c => c.classList.toggle('hide', f !== 'all' && c.dataset.cat !== f));
  if (!quiet && window.ScrollTrigger) ScrollTrigger.refresh();
}
$$('.chip').forEach(c => c.addEventListener('click', () => filter(c.dataset.f)));

function lock(on) { $('#scrim').classList.toggle('on', on); if (window.lenis) on ? lenis.stop() : lenis.start(); }
function show(sel) { $(sel).classList.add('on'); $(sel).setAttribute('aria-hidden', 'false'); lock(true); }
function openP(id, keep) {
  cur = prod(id); if (!keep) size = null;
  const [name, desc] = cur[S.lang];
  $('#mCat').textContent = t('cats')[cur.cat]; $('#mName').textContent = name; $('#mDesc').textContent = desc;
  const mp = () => { $('#mPrice').textContent = cur.prices ? (size === null ? money(fromPrice(cur)) + t('from') : money(priceOf(cur, size))) : money(cur.price); }; mp();
  $('#mImg').src = img(cur.imgs[0]); $('#mImg').alt = name;
  $('#mThumbs').innerHTML = cur.imgs.length > 1 ? cur.imgs.map((i, k) => `<button class="${k ? '' : 'on'}" data-i="${i}"><img src="${img(i)}" alt=""></button>`).join('') : '';
  $$('#mThumbs button').forEach(b => b.addEventListener('click', () => { $('#mImg').src = img(b.dataset.i); $$('#mThumbs button').forEach(x => x.classList.toggle('on', x === b)); }));
  $('#mSizes').innerHTML = sizesOf(cur).map((s, k) => `<button data-k="${k}" class="${size === k ? 'on' : ''}">${s}</button>`).join('');
  $$('#mSizes button').forEach(b => b.addEventListener('click', () => { size = +b.dataset.k; $$('#mSizes button').forEach(x => x.classList.toggle('on', x === b)); mp(); }));
  $('#mAsk').href = `https://m.me/${FB}?text=${encodeURIComponent(t('ask') + ' ' + name)}`;
  $('#bag').classList.remove('on'); $('#bag').setAttribute('aria-hidden', 'true');
  show('#modal');
}
function closeAll() { ['#modal', '#bag'].forEach(s => { $(s).classList.remove('on'); $(s).setAttribute('aria-hidden', 'true'); }); lock(false); }
$$('[data-close]').forEach(b => b.addEventListener('click', closeAll));
$('#scrim').addEventListener('click', closeAll);
addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
$$('[data-open]').forEach(b => b.addEventListener('click', () => openP(b.dataset.open)));

$('#mAdd').addEventListener('click', () => {
  if (size === null) { toast(t('pick')); $('#mSizes').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], 300); return; }
  cart.add(cur.id, size); renderBag(); toast(t('added'));
  $('#modal').classList.remove('on'); $('#modal').setAttribute('aria-hidden', 'true'); show('#bag');
});
function renderBag() {
  const it = cart.items;
  $('#bagList').innerHTML = it.length ? it.map((b, i) => { const p = prod(b.id); return `<div class="bitem"><img src="${img(p.imgs[0])}" alt="">
    <div><b>${esc(p[S.lang][0])}</b><small>${t('size')}: ${sizesOf(p)[b.k]} · ${money(priceOf(p, b.k) * b.q)}</small>
    <div class="qty"><button data-dq="${i}" aria-label="-">−</button><span>${b.q}</span><button data-iq="${i}" aria-label="+">+</button></div></div>
    <button class="rm" data-rm="${i}">${t('remove')}</button></div>`; }).join('') : `<p class="empty">${t('empty')}</p>`;
  $('#checkoutBtn').classList.toggle('off', !it.length);
  $('#bagSub').textContent = money(cart.subtotal()); $('#bagSum').hidden = !it.length;
  $$('[data-rm]').forEach(b => b.addEventListener('click', () => { cart.setQ(+b.dataset.rm, 0); renderBag(); }));
  $$('[data-dq]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.dq; cart.setQ(i, cart.items[i].q - 1); renderBag(); }));
  $$('[data-iq]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.iq; cart.setQ(i, cart.items[i].q + 1); renderBag(); }));
}
$('#bagBtn').addEventListener('click', () => show('#bag'));
$('#contBtn').addEventListener('click', closeAll);
$('#checkoutBtn').addEventListener('click', e => { if (!cart.items.length) { e.preventDefault(); toast(t('empty')); } });

let lenis = null;
if (window.Lenis) {
  lenis = window.lenis = new Lenis({ duration: 1.15 });
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const el = $(a.getAttribute('href')); if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -70 }); } }));
}
function reveal() {
  if (!window.gsap) { $$('.rv').forEach(e => { e.style.opacity = 1; e.style.transform = 'none'; }); return; }
  $$('.rv').forEach(el => { if (el._rv) return; el._rv = 1;
    gsap.to(el, { opacity: 1, y: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }); });
}
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(tm => lenis.raf(tm * 1000)); gsap.ticker.lagSmoothing(0); }
  $$('[data-py]').forEach(im => gsap.fromTo(im, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: im.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  gsap.from('.hero-copy > *', { opacity: 0, y: 30, duration: 1, stagger: .12, ease: 'power3.out' });
  gsap.from('.hb img', { scale: 1.12, duration: 1.8, stagger: .12, ease: 'power3.out' });
} else if (lenis) { (function raf(tm) { lenis.raf(tm); requestAnimationFrame(raf); })(0); }

hooks.push(() => { render(); renderBag(); if (cur && $('#modal').classList.contains('on')) openP(cur.id, true); reveal(); });
initChrome(); applyLang();
})();
