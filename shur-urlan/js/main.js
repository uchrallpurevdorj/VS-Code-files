(() => {
const FB = 'shururlann';
const P = [
  { id: 'black-gold', cat: 'long', imgs: ['black-gold-front', 'black-gold-back'],
    mn: ['Алтан медальон', 'Хар торгон урт дээл, алтан утсан дугуй хатгамал хээтэй, бордо өнгийн ханцуйн эмжээртэй.'],
    en: ['Golden medallion', 'Long black satin deel with round gold embroidered medallions and burgundy cuff trim.'] },
  { id: 'white-tunic', cat: 'short', imgs: ['white-tunic-1', 'white-tunic-2'],
    mn: ['Цагаан гялтгар', 'Цагаан богино дээл, жижиг гялтгар чимэглэлтэй, ижил даавуун бүстэй. Өмд, юбкатай өмсөхөд тохирно.'],
    en: ['White sparkle', 'Short white deel with fine sparkle details and a matching tie belt. Pairs with trousers or a skirt.'] },
  { id: 'peach-floral', cat: 'long', imgs: ['peach-floral'],
    mn: ['Шаргал эрвээхэй', 'Шаргал бор өнгийн дунд урт дээл, пеон цэцэг, эрвээхэйн хээтэй, хүрэн эмжээр, товчтой.'],
    en: ['Amber butterfly', 'Midi deel in warm amber with peony and butterfly print, brown piping and knot buttons.'] },
  { id: 'lavender-floral', cat: 'long', imgs: ['lavender-floral'],
    mn: ['Ногоон эмжээр', 'Цайвар ягаан суурьтай цэцэгт эрвээхэйн хээтэй дээл, ногоон эмжээр, товчтой.'],
    en: ['Green piping', 'Soft lilac deel with floral and butterfly print, finished with green piping and knot buttons.'] },
  { id: 'mist-butterfly', cat: 'long', imgs: ['mist-butterfly'],
    mn: ['Мананцар эрвээхэй', 'Саарал шаргал урт дээл, хар хилэн ханцуйн нугалаас, хар торгон бүстэй.'],
    en: ['Misty butterfly', 'Long taupe deel with butterfly print, black velvet cuffs and a black satin sash.'] },
  { id: 'family-queen', cat: 'family', imgs: ['hero-family'], sizes: ['Аав', 'Ээж', 'Хүүхэд'], sizesEn: ['Father', 'Mother', 'Child'],
    mn: ['Хатан гэр бүлийн сет', 'Хөх ягаан өнгийн гэр бүлийн сет. Эмэгтэй, охидын дээл дээр хатны зурагтай хээ, эрэгтэй, хүүдээ ижил өнгийн дээл.'],
    en: ['Queen family set', 'Indigo family set. Women and girls wear the queen portrait print, men and boys a matching plain deel.'] }
];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL'];
const T = {
  mn: {
    'nav.collection': 'Цуглуулга', 'nav.family': 'Гэр бүлийн сет', 'nav.about': 'Бидний тухай', 'nav.care': 'Захиалах',
    'bag.btn': 'Сонгосон', 'hero.label': 'Монголын үндэсний үйлдвэрлэгч', 'hero.title': 'Үндэсний хээ,<br><em>өнөөгийн</em> хэлбэр',
    'hero.lead': 'Уламжлалт дээлийн хэлбэрийг баяр ёслол, өдөр тутамд өмсөхүйц загвараар урлана.', 'hero.cta': 'Цуглуулга үзэх', 'hero.cta2': 'Гэр бүлийн сет',
    'about.label': 'Шүр урлан', 'about.title': 'Дээл бүр өөрийн түүхтэй',
    'about.p1': 'Бид Монгол дээлийн зах, энгэр, товчлуур, ханцуйн хэлбэрийг хадгалж, хээ, өнгө, даавуугаараа өнөөгийн хэрэглэгчид ойртуулдаг.',
    'about.p2': 'Хар торгон дээр алтан хатгамал, эрвээхэй, цэцэгт хээ, гэр бүлээрээ өмсөх сет. Цагаан сар, хурим, зураг авалт, өдөр тутамд тохирно.',
    'about.c1': 'Хатгамал хээ', 'about.c1d': 'Алтан медальон', 'about.c2': 'Эмэгтэй, эрэгтэй, хүүхэд', 'about.c2d': 'Бүх насанд', 'about.c3': 'Гэр бүлийн сет', 'about.c3d': 'Нэг хээтэй хамтдаа',
    'col.label': 'Цуглуулга', 'col.title': 'Шинэ загварууд', 'f.all': 'Бүгд', 'f.long': 'Урт дээл', 'f.short': 'Богино дээл', 'f.family': 'Гэр бүлийн сет',
    'fam.label': 'Гэр бүлийн сет', 'fam.title': 'Нэг хээ, нэг гэр бүл', 'fam.p': 'Аав, ээж, хүүхдүүд нэг өнгө, нэг хээтэй. Гэр бүлийн зураг авалт, баяр ёслолд зориулсан сет.', 'fam.cta': 'Сетийг үзэх',
    'care.label': 'Захиалах', 'care.title': 'Хэрхэн захиалах вэ', 'care.c1': 'Загвараа сонго', 'care.c1d': 'Таалагдсан дээлээ размертай нь «Сонгосон» руу нэм.',
    'care.c2': 'Messenger-ээр илгээ', 'care.c2d': 'Сонгосон жагсаалтаа нэг товчоор Шүр урлан руу илгээнэ.', 'care.c3': 'Размер, үнэ баталгаажуул', 'care.c3d': 'Манай ажилтан хэмжээ, үнэ, хүргэлтийг тантай тохирно.',
    'ftr.tag': 'Монголын үндэсний үйлдвэрлэгч «Шүр урлан»', 'ftr.shop': 'Дэлгүүр', 'ftr.contact': 'Холбоо барих',
    'm.size': 'Размер', 'm.note': 'Үнэ, хэмжээг Messenger-ээр баталгаажуулна.', 'm.add': 'Сонгосон руу нэмэх', 'm.ask': 'Messenger-ээр асуух',
    'bag.title': 'Сонгосон загварууд', 'bag.note': 'Жагсаалт хуулагдаж Messenger нээгдэнэ. Чатанд буулгаад илгээнэ үү.', 'bag.send': 'Messenger-ээр илгээх',
    more: 'Дэлгэрэнгүй', empty: 'Одоогоор сонгосон загвар алга.', remove: 'Хасах', added: 'Сонгосон руу нэмэгдлээ', pick: 'Эхлээд размер сонгоно уу',
    copied: 'Жагсаалт хуулагдлаа. Messenger-т буулгана уу.', size: 'Размер', hello: 'Сайн байна уу! Дараах загваруудыг захиалмаар байна:', ask: 'Сайн байна уу! Энэ загварын үнэ, размерыг асууя:',
    cats: { long: 'Урт дээл', short: 'Богино дээл', family: 'Гэр бүлийн сет' }
  },
  en: {
    'nav.collection': 'Collection', 'nav.family': 'Family sets', 'nav.about': 'About', 'nav.care': 'How to order',
    'bag.btn': 'Selected', 'hero.label': 'Mongolian national clothing', 'hero.title': 'Heritage patterns,<br><em>modern</em> form',
    'hero.lead': 'Traditional deel silhouettes, crafted for celebrations and everyday wear.', 'hero.cta': 'View collection', 'hero.cta2': 'Family sets',
    'about.label': 'Shur Urlan', 'about.title': 'Every deel tells a story',
    'about.p1': 'We keep the collar, overlap, knot buttons and sleeves of the Mongolian deel, and bring it closer to today with new prints, colors and fabrics.',
    'about.p2': 'Gold embroidery on black satin, butterflies and florals, matching sets for the whole family. For Tsagaan Sar, weddings, photo shoots and every day.',
    'about.c1': 'Embroidery', 'about.c1d': 'Gold medallions', 'about.c2': 'Women, men, kids', 'about.c2d': 'For all ages', 'about.c3': 'Family sets', 'about.c3d': 'One pattern together',
    'col.label': 'Collection', 'col.title': 'New designs', 'f.all': 'All', 'f.long': 'Long deel', 'f.short': 'Short deel', 'f.family': 'Family sets',
    'fam.label': 'Family set', 'fam.title': 'One pattern, one family', 'fam.p': 'Parents and children in one color and one print. Made for family portraits and celebrations.', 'fam.cta': 'View the set',
    'care.label': 'How to order', 'care.title': 'Ordering is simple', 'care.c1': 'Pick your design', 'care.c1d': 'Add the deel you like, with your size, to “Selected”.',
    'care.c2': 'Send on Messenger', 'care.c2d': 'Send your list to Shur Urlan in one tap.', 'care.c3': 'Confirm size and price', 'care.c3d': 'Our team confirms the fit, price and delivery with you.',
    'ftr.tag': 'Mongolian national clothing maker “Shur Urlan”', 'ftr.shop': 'Shop', 'ftr.contact': 'Contact',
    'm.size': 'Size', 'm.note': 'Price and size are confirmed on Messenger.', 'm.add': 'Add to selected', 'm.ask': 'Ask on Messenger',
    'bag.title': 'Selected designs', 'bag.note': 'Your list is copied and Messenger opens. Paste it into the chat and send.', 'bag.send': 'Send on Messenger',
    more: 'Details', empty: 'No designs selected yet.', remove: 'Remove', added: 'Added to selected', pick: 'Choose a size first',
    copied: 'List copied. Paste it in Messenger.', size: 'Size', hello: 'Hello! I would like to order:', ask: 'Hello! What is the price and size for this design:',
    cats: { long: 'Long deel', short: 'Short deel', family: 'Family set' }
  }
};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('su_' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('su_' + k, JSON.stringify(v)); } catch (e) {} } };
let lang = store.get('lang', 'mn'), bag = store.get('bag', []), cur = null, size = null;
const t = k => T[lang][k] ?? k;
const img = n => `assets/${n}.jpg`;
const prod = id => P.find(p => p.id === id);
const sizesOf = p => lang === 'en' && p.sizesEn ? p.sizesEn : (p.sizes || SIZES);

function render() {
  $('#grid').innerHTML = P.map(p => `<button class="card rv" data-id="${p.id}" data-cat="${p.cat}">
    <div class="ph">${p.imgs.slice(0, 2).map(i => `<img src="${img(i)}" alt="${p[lang][0]}" loading="lazy">`).join('')}<span class="tag">${t('cats')[p.cat]}</span></div>
    <div class="meta"><h3>${p[lang][0]}</h3><span class="more">${t('more')} →</span></div></button>`).join('');
  $$('.card').forEach(c => c.addEventListener('click', () => openP(c.dataset.id)));
  filter($('.chip.on').dataset.f, true);
}
function applyLang() {
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(e => e.textContent = t(e.dataset.i18n));
  $$('[data-i18n-html]').forEach(e => e.innerHTML = t(e.dataset.i18nHtml));
  $('#langBtn').textContent = lang === 'mn' ? 'EN' : 'MN';
  render(); renderBag();
  if (cur && $('#modal').classList.contains('on')) openP(cur.id, true);
  reveal();
}
function filter(f, quiet) {
  $$('.chip').forEach(c => c.classList.toggle('on', c.dataset.f === f));
  $$('.card').forEach(c => c.classList.toggle('hide', f !== 'all' && c.dataset.cat !== f));
  if (!quiet && window.ScrollTrigger) ScrollTrigger.refresh();
}
$$('.chip').forEach(c => c.addEventListener('click', () => filter(c.dataset.f)));

function lock(on) { $('#scrim').classList.toggle('on', on); if (window.lenis) on ? lenis.stop() : lenis.start(); }
function openP(id, keep) {
  cur = prod(id); if (!keep) size = null;
  const [name, desc] = cur[lang];
  $('#mCat').textContent = t('cats')[cur.cat]; $('#mName').textContent = name; $('#mDesc').textContent = desc;
  $('#mImg').src = img(cur.imgs[0]); $('#mImg').alt = name;
  $('#mThumbs').innerHTML = cur.imgs.length > 1 ? cur.imgs.map((i, k) => `<button class="${k ? '' : 'on'}" data-i="${i}"><img src="${img(i)}" alt=""></button>`).join('') : '';
  $$('#mThumbs button').forEach(b => b.addEventListener('click', () => { $('#mImg').src = img(b.dataset.i); $$('#mThumbs button').forEach(x => x.classList.toggle('on', x === b)); }));
  $('#mSizes').innerHTML = sizesOf(cur).map((s, k) => `<button data-k="${k}" class="${size === k ? 'on' : ''}">${s}</button>`).join('');
  $$('#mSizes button').forEach(b => b.addEventListener('click', () => { size = +b.dataset.k; $$('#mSizes button').forEach(x => x.classList.toggle('on', x === b)); }));
  $('#mAsk').href = `https://m.me/${FB}?text=${encodeURIComponent(t('ask') + ' ' + name)}`;
  $('#modal').classList.add('on'); $('#modal').setAttribute('aria-hidden', 'false'); lock(true);
}
function closeAll() {
  ['#modal', '#bag'].forEach(s => { $(s).classList.remove('on'); $(s).setAttribute('aria-hidden', 'true'); });
  lock(false);
}
$$('[data-close]').forEach(b => b.addEventListener('click', closeAll));
$('#scrim').addEventListener('click', closeAll);
addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
$$('[data-open]').forEach(b => b.addEventListener('click', () => openP(b.dataset.open)));

function toast(m) { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2200); }
$('#mAdd').addEventListener('click', () => {
  if (size === null) { toast(t('pick')); $('#mSizes').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], 300); return; }
  bag.push({ id: cur.id, k: size }); store.set('bag', bag); renderBag(); toast(t('added'));
  $('#modal').classList.remove('on'); $('#bag').classList.add('on'); $('#bag').setAttribute('aria-hidden', 'false');
});
function renderBag() {
  $('#bagCount').textContent = bag.length;
  $('#bagList').innerHTML = bag.length ? bag.map((b, i) => { const p = prod(b.id); return `<div class="bitem"><img src="${img(p.imgs[0])}" alt=""><div><b>${p[lang][0]}</b><small>${t('size')}: ${sizesOf(p)[b.k]}</small></div><button data-rm="${i}">${t('remove')}</button></div>`; }).join('') : `<p class="empty">${t('empty')}</p>`;
  $$('[data-rm]').forEach(b => b.addEventListener('click', () => { bag.splice(+b.dataset.rm, 1); store.set('bag', bag); renderBag(); }));
}
$('#bagBtn').addEventListener('click', () => { $('#bag').classList.add('on'); $('#bag').setAttribute('aria-hidden', 'false'); lock(true); });
$('#sendBtn').addEventListener('click', async () => {
  if (!bag.length) { toast(t('empty')); return; }
  const msg = t('hello') + '\n' + bag.map((b, i) => { const p = prod(b.id); return `${i + 1}. ${p[lang][0]} — ${t('size')}: ${sizesOf(p)[b.k]}`; }).join('\n');
  try { await navigator.clipboard.writeText(msg); toast(t('copied')); } catch (e) {}
  window.open(`https://m.me/${FB}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
});

const root = document.documentElement;
root.dataset.theme = store.get('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
$('#themeBtn').addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', root.dataset.theme); });
$('#langBtn').addEventListener('click', () => { lang = lang === 'mn' ? 'en' : 'mn'; store.set('lang', lang); applyLang(); });
const nav = $('#nav'), burger = $('#burger');
burger.addEventListener('click', () => { nav.classList.toggle('on'); burger.classList.toggle('on'); });
$$('#nav a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('on'); burger.classList.remove('on'); }));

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
  gsap.from('.hm-side', { opacity: 0, y: 60, duration: 1.2, delay: .3, ease: 'power3.out' });
} else if (lenis) { (function raf(tm) { lenis.raf(tm); requestAnimationFrame(raf); })(0); }
addEventListener('scroll', () => $('#hdr').classList.toggle('solid', scrollY > 40), { passive: true });
applyLang();

})();
