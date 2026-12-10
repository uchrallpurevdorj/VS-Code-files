// Багш нарын танилцуулга: жагсаалт + дэлгэрэнгүй (?id=…)
const DW = window.DW;
const $ = s => document.querySelector(s);
const E = DW.esc;
await DW.ready;
let T = [];
try { T = await DW.listTProfiles(false); } catch (e) { $('#tList').innerHTML = `<div class="alert">${E(DW.friendly(e))}</div>`; throw e; }

const av = (t, cls = '') => t.photo ? `<img class="${cls}" src="${E(t.photo)}" alt="${E(t.name)}" loading="lazy">` : `<span class="tav ${cls}">${E(DW.initials({ name: t.name }))}</span>`;
const chips = t => String(t.subjects || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 8).map(x => `<span class="tchip">${E(x)}</span>`).join('');

function list() {
  document.title = 'Багш нар — Мөрөөдлийн жим';
  document.body.classList.remove('t-det'); $('#tHero').classList.remove('hidden'); $('#tView').classList.add('hidden'); $('#tList').classList.remove('hidden');
  $('#tList').innerHTML = T.length
    ? `<div class="tgrid">${T.map(t => `<a class="tcard" href="?id=${E(t.id)}" data-id="${E(t.id)}"><div class="tcard__ph">${av(t)}</div><div class="tcard__b"><b>${E(t.name)}</b><small>${E(t.title || '')}</small><div class="tchips">${chips(t)}</div><span class="tcard__go">Дэлгэрэнгүй →</span></div></a>`).join('')}</div>`
    : '<div class="panel empty"><b>Багш нарын танилцуулга удахгүй нэмэгдэнэ.</b><br><a class="btn btn--line" href="../">← Нүүр хуудас</a></div>';
}
function detail(t) {
  document.title = `${t.name} — Мөрөөдлийн жим`;
  $('#tHero').classList.add('hidden'); $('#tList').classList.add('hidden'); $('#tView').classList.remove('hidden'); document.body.classList.add('t-det');
  const facts = [['Туршлага', t.exp], ['Чиглэл', t.title], ['Заадаг сэдэв', String(t.subjects || '').split(',').map(x => x.trim()).filter(Boolean).join(' · ')]].filter(f => f[1]);
  const others = T.filter(x => x.id !== t.id);
  $('#tView').innerHTML = `
    <section class="tdet">
      <div class="tdet__bg" ${t.photo ? `style="background-image:url('${E(t.photo)}')"` : ''}></div>
      <div class="wrap tdet__in">
        <a class="tdet__back" href="./" aria-label="Бүх багш">←</a>
        <div class="tdet__ph">${av(t)}</div>
        <div class="tdet__t">
          <span class="eyebrow" style="color:#fff;opacity:.8">Багш</span>
          <h1>${E(t.name)}</h1>
          ${t.title ? `<p class="tdet__sub">${E(t.title)}</p>` : ''}
          <div class="tchips tchips--w">${chips(t)}</div>
        </div>
      </div>
    </section>
    <div class="wrap tdet__body">
      ${t.bio ? `<p class="tdet__bio">${E(t.bio).replace(/\n/g, '<br>')}</p>` : ''}
      <div class="tdet__cta"><a class="btn btn--accent" href="../enroll/">Бүртгүүлэх <span class="arr">→</span></a><a class="btn btn--line" href="./">Бүх багш</a></div>
      ${facts.length ? `<div class="tfacts">${facts.map(f => `<div><small>${E(f[0])}</small><b>${E(f[1])}</b></div>`).join('')}</div>` : ''}
      ${others.length ? `<h3 class="t" style="margin:40px 0 16px;font-size:20px">Бусад багш нар</h3><div class="tgrid tgrid--s">${others.map(o => `<a class="tcard" href="?id=${E(o.id)}"><div class="tcard__ph">${av(o)}</div><div class="tcard__b"><b>${E(o.name)}</b><small>${E(o.title || '')}</small></div></a>`).join('')}</div>` : ''}
    </div>`;
  scrollTo({ top: 0 });
}
function route() {
  const id = new URLSearchParams(location.search).get('id');
  const t = id && T.find(x => x.id === id);
  t ? detail(t) : list();
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="?id="], a.tdet__back, .tdet__cta a[href="./"]'); if (!a || e.metaKey || e.ctrlKey) return;
  e.preventDefault(); history.pushState({}, '', a.getAttribute('href') === './' || a.classList.contains('tdet__back') ? location.pathname : location.pathname + a.getAttribute('href')); route();
});
addEventListener('popstate', route);
route();
