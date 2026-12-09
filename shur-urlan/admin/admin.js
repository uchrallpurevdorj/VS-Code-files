(async () => {
const SU = window.SU, { money, esc, $, $$, SIZES } = SU;
const B = await SUA.init();
const root = document.documentElement;
root.dataset.theme = SU.store.get('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

let me = null, view = null, products = [], orders = [], ordersAt = 0, settings = null;
const CATS = { long: 'Урт дээл', short: 'Богино дээл', family: 'Гэр бүлийн сет' };
const STAGES = ['Шинэ', 'Бэлдэж байна', 'Хүргэлтэд гарсан', 'Хүргэсэн', 'Цуцалсан'];
const isOwner = () => me && me.role === 'owner';
const toast = m => { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2800); };
const icon = n => `<svg><use href="#i-${n}"/></svg>`;
const num = v => +String(v).replace(/[^\d]/g, '') || 0;
const busy = (btn, on, txt) => { if (!btn) return; if (on) { btn.dataset.t = btn.innerHTML; btn.disabled = true; btn.textContent = txt || 'Түр хүлээнэ үү…'; } else { btn.disabled = false; if (btn.dataset.t) btn.innerHTML = btn.dataset.t; } };
function confirmBox(title, text, yes = 'Тийм') {
  return new Promise(res => {
    $('#cTitle').textContent = title; $('#cText').textContent = text; $('#cYes').textContent = yes; $('#confirm').classList.remove('hide');
    const done = v => { $('#confirm').classList.add('hide'); $('#cYes').onclick = $('#cNo').onclick = null; res(v); };
    $('#cYes').onclick = () => done(true); $('#cNo').onclick = () => done(false);
  });
}

// ---------------- auth ----------------
if (B.mode === 'demo') { $('#demoNote').classList.remove('hide'); $('#modeBar').classList.remove('hide'); }
B.onAuth(u => {
  $('#boot').classList.add('hide');
  me = u && !u.denied ? u : null;
  $('#login').classList.toggle('hide', !!me); $('#app').classList.toggle('hide', !me);
  $('#denied').classList.toggle('hide', !(u && u.denied));
  if (me) startApp();
});
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, btn = $('#loginBtn'); $('#loginErr').textContent = '';
  if (!f.email.value || !f.password.value) { $('#loginErr').textContent = 'Имэйл, нууц үгээ оруулна уу.'; return; }
  busy(btn, true, 'Нэвтэрч байна…');
  try { await B.signIn(f.email.value, f.password.value); f.password.value = ''; }
  catch (err) { $('#loginErr').textContent = SUA.friendly(err); }
  finally { busy(btn, false); }
});
$('#forgotBtn').addEventListener('click', async () => {
  const email = $('#loginForm').email.value.trim();
  if (!email) { $('#loginErr').textContent = 'Эхлээд имэйлээ бичээд дахин дарна уу.'; return; }
  try { await B.resetPassword(email); toast('Нууц үг сэргээх холбоос ' + email + ' руу очлоо.'); } catch (err) { $('#loginErr').textContent = SUA.friendly(err); }
});
$('#deniedOut').addEventListener('click', () => B.signOut());
$('#outBtn').addEventListener('click', async () => { if (await confirmBox('Гарах уу?', 'Админ самбараас гарна.', 'Гарах')) B.signOut(); });
$('#themeBtn').addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; SU.store.set('theme', root.dataset.theme); });

// ---------------- shell ----------------
let started = false;
function startApp() {
  $('#whoName').textContent = me.name; $('#whoRole').textContent = isOwner() ? 'Эзэн' : 'Ажилтан';
  $('#av').textContent = (me.name || me.email).trim()[0].toUpperCase();
  $$('[data-owner]').forEach(b => b.classList.toggle('hide', !isOwner()));
  $('#tabbar').innerHTML = $$('#snav button:not(.hide)').map(b => b.outerHTML.replace(' id="nNew"', '')).join('');
  $$('#snav button, #tabbar button').forEach(b => b.onclick = () => go(b.dataset.v));
  if (!started) { started = true; addEventListener('hashchange', () => go(location.hash.slice(1), true)); }
  go(location.hash.slice(1) || 'products', true);
  loadOrders(true).catch(() => {});
}
function go(v, fromHash) {
  if (!['products', 'orders', 'settings', 'staff'].includes(v) || (['settings', 'staff'].includes(v) && !isOwner())) v = 'products';
  view = v; if (!fromHash && location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
  $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  $$('#snav button, #tabbar button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  scrollTo(0, 0);
  ({ products: loadProducts, orders: () => loadOrders(), settings: loadSettings, staff: loadStaff })[v]();
}
function openDrawer(id) { $('#' + id).classList.add('on'); $('#' + id).setAttribute('aria-hidden', 'false'); $('#scrim').classList.add('on'); document.body.style.overflow = 'hidden'; }
function closeDrawers() { $$('.drawer').forEach(d => { d.classList.remove('on'); d.setAttribute('aria-hidden', 'true'); }); $('#scrim').classList.remove('on'); document.body.style.overflow = ''; }
$$('[data-close]').forEach(b => b.addEventListener('click', closeDrawers));
$('#scrim').addEventListener('click', closeDrawers);
addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawers(); });

// ---------------- products ----------------
let pCat = '', pq = '';
async function loadProducts() {
  $('#plist').innerHTML = '<div class="empty">Ачаалж байна…</div>';
  try { products = await B.listProducts(); } catch (err) { $('#plist').innerHTML = `<div class="empty"><h3>Алдаа</h3>${esc(SUA.friendly(err))}</div>`; return; }
  renderProducts();
}
const priceRange = p => { const a = Math.min(...p.prices), b = Math.max(...p.prices); return a === b ? money(a) : money(a) + ' – ' + money(b); };
function renderProducts() {
  $('#pCount').textContent = products.length ? `· ${products.length}` : '';
  if (!products.length) {
    $('#plist').innerHTML = `<div class="empty"><h3>Бүтээгдэхүүн алга</h3>${isOwner() ? 'Сайт дээр одоо байгаа 6 бүтээгдэхүүнийг нэг товчоор оруулж болно.<br><button class="btn primary" id="seedBtn">Одоогийн бүтээгдэхүүнийг оруулах</button>' : 'Эзэн бүтээгдэхүүн оруулаагүй байна.'}</div>`;
    $('#seedBtn') && ($('#seedBtn').onclick = async e => { busy(e.target, true); try { await B.seedProducts(); toast('Оруулсан'); loadProducts(); } catch (err) { toast(SUA.friendly(err)); busy(e.target, false); } });
    return;
  }
  const filtered = !!(pCat || pq);
  const list = products.filter(p => (!pCat || p.cat === pCat) && (!pq || (p.nameMn + ' ' + p.nameEn).toLowerCase().includes(pq)));
  $('#plist').innerHTML = list.length ? list.map(p => { const i = products.indexOf(p); return `<div class="prow ${p.visible ? '' : 'off'}" data-id="${esc(p.id)}">
    <div class="ord">${filtered ? '' : `<button data-mv="-1" ${i ? '' : 'disabled'} title="Дээш">${icon('up')}</button><button data-mv="1" ${i < products.length - 1 ? '' : 'disabled'} title="Доош">${icon('down')}</button>`}</div>
    <img class="pth" src="${esc(SU.img(p.imgs[0] || 'logo-full'))}" alt="" loading="lazy">
    <div class="pn"><b>${esc(p.nameMn)}</b><small>${esc(p.nameEn || '')}</small><br><span class="tag">${CATS[p.cat]}</span> ${p.visible ? '' : '<span class="tag">Нуугдсан</span>'}</div>
    <div class="pc">${p.sizes.length} размер · ${p.imgs.length} зураг</div>
    <div class="pp">${priceRange(p)}</div>
    <div class="pact"><label class="sw" title="Сайт дээр харагдах"><input type="checkbox" data-vis ${p.visible ? 'checked' : ''}><span class="tg"></span></label><button class="btn ghost sm" data-edit>Засах</button></div>
  </div>`; }).join('') : '<div class="empty">Тохирох бүтээгдэхүүн алга.</div>';
  $$('.prow').forEach(r => {
    const p = products.find(x => x.id === r.dataset.id);
    r.querySelector('[data-edit]').onclick = () => openEditor(p);
    r.querySelector('.pth').onclick = () => openEditor(p);
    r.querySelector('[data-vis]').onchange = async e => { const v = e.target.checked; try { await B.saveProduct(p.id, { ...strip(p), visible: v }); p.visible = v; r.classList.toggle('off', !v); toast(v ? 'Сайт дээр харагдана' : 'Сайтаас нуулаа'); renderProducts(); } catch (err) { e.target.checked = !v; toast(SUA.friendly(err)); } };
    r.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => move(p, +b.dataset.mv));
  });
}
const strip = p => { const { id, updatedAt, updatedBy, ...d } = p; return d; };
async function move(p, dir) {
  const i = products.indexOf(p), j = i + dir; if (j < 0 || j >= products.length) return;
  [products[i], products[j]] = [products[j], products[i]];
  products.forEach((x, k) => x._o = k);
  renderProducts();
  try { await Promise.all(products.filter(x => x.order !== x._o).map(x => { x.order = x._o; return B.saveProduct(x.id, strip(x)); })); }
  catch (err) { toast(SUA.friendly(err)); loadProducts(); }
}
$$('#pChips .chip').forEach(c => c.onclick = () => { pCat = c.dataset.c; $$('#pChips .chip').forEach(x => x.classList.toggle('on', x === c)); renderProducts(); });
$('#pq').addEventListener('input', e => { pq = e.target.value.trim().toLowerCase(); renderProducts(); });
$('#newProd').addEventListener('click', () => openEditor(null));

// ---------- editor ----------
let ed = null;
const PRESETS = { std: [SIZES, SIZES.map(() => '')], fam: [['Аав', 'Ээж', 'Хүүхэд'], ['Father', 'Mother', 'Child']], one: [['Нэг размер'], ['One size']] };
function openEditor(p) {
  const f = $('#eForm'); f.reset(); $('#eErr').textContent = '';
  ed = p ? { id: p.id, imgs: p.imgs.slice(), sizes: p.sizes.map((s, i) => ({ mn: s, en: p.sizesEn[i] || '', price: p.prices[i] })) }
    : { id: null, imgs: [], sizes: SIZES.map(s => ({ mn: s, en: '', price: '' })) };
  $('#eTitle').textContent = p ? 'Бүтээгдэхүүн засах' : 'Шинэ бүтээгдэхүүн';
  ['nameMn', 'nameEn', 'descMn', 'descEn'].forEach(k => f[k].value = p ? p[k] || '' : '');
  f.cat.value = p ? p.cat : 'long'; f.visible.checked = p ? p.visible : true;
  $('#eDel').classList.toggle('hide', !p || !isOwner());
  renderImgs(); renderSizes(); openDrawer('editor');
  $('#eForm').scrollTop = 0;
}
function renderImgs() {
  $('#eImgs').innerHTML = ed.imgs.map((u, i) => `<div class="im ${u === '…' ? 'loading' : ''}">${u === '…' ? '' : `<img src="${esc(SU.img(u))}" alt="">`}${i === 0 && u !== '…' ? '<span class="cover">НҮҮР</span>' : ''}
    ${u === '…' ? '' : `<div class="ctl"><button type="button" data-l="${i}" ${i ? '' : 'disabled'} title="Зүүн">${icon('left')}</button><button type="button" data-d="${i}" title="Устгах">${icon('x')}</button><button type="button" data-r="${i}" ${i < ed.imgs.length - 1 ? '' : 'disabled'} title="Баруун">${icon('right')}</button></div>`}</div>`).join('')
    + `<button type="button" class="addimg" id="addImg">${icon('img')}<span>Зураг нэмэх<br><small>эсвэл чирж оруулах</small></span></button>`;
  const sw = (i, j) => { [ed.imgs[i], ed.imgs[j]] = [ed.imgs[j], ed.imgs[i]]; renderImgs(); };
  $$('#eImgs [data-l]').forEach(b => b.onclick = () => sw(+b.dataset.l, +b.dataset.l - 1));
  $$('#eImgs [data-r]').forEach(b => b.onclick = () => sw(+b.dataset.r, +b.dataset.r + 1));
  $$('#eImgs [data-d]').forEach(b => b.onclick = () => { ed.imgs.splice(+b.dataset.d, 1); renderImgs(); });
  const add = $('#addImg');
  add.onclick = () => $('#eFile').click();
  add.ondragover = e => { e.preventDefault(); add.classList.add('drag'); };
  add.ondragleave = () => add.classList.remove('drag');
  add.ondrop = e => { e.preventDefault(); add.classList.remove('drag'); uploadFiles(e.dataTransfer.files); };
}
$('#eFile').addEventListener('change', e => { uploadFiles(e.target.files); e.target.value = ''; });
async function uploadFiles(files) {
  const list = [...files].filter(f => f.type.startsWith('image/')).slice(0, 12 - ed.imgs.length);
  if (!list.length) return;
  const target = ed;
  await Promise.all(list.map(async file => {
    const slot = target.imgs.push('…') - 1; renderImgs();
    try { target.imgs[slot] = await B.upload(file); }
    catch (err) { target.imgs[slot] = null; toast('Зураг байршуулж чадсангүй: ' + SUA.friendly(err)); }
    if (ed === target) { target.imgs = target.imgs.filter(Boolean); renderImgs(); }
  }));
}
function renderSizes() {
  $('#eSizes').innerHTML = '<div class="szh"><span>Размер (MN)</span><span>Размер (EN)</span><span>Үнэ (₮)</span><span></span></div>' + ed.sizes.map((s, i) => `<div class="sz">
    <input data-k="mn" data-i="${i}" value="${esc(s.mn)}" maxlength="24"><input data-k="en" data-i="${i}" value="${esc(s.en)}" placeholder="${esc(s.mn)}" maxlength="24">
    <input data-k="price" data-i="${i}" value="${s.price ? Number(s.price).toLocaleString('en-US') : ''}" inputmode="numeric" placeholder="0">
    <button type="button" class="ib" data-rm="${i}" ${ed.sizes.length > 1 ? '' : 'disabled'} title="Хасах">${icon('x')}</button></div>`).join('');
  $$('#eSizes input').forEach(inp => inp.oninput = () => { const s = ed.sizes[+inp.dataset.i]; s[inp.dataset.k] = inp.dataset.k === 'price' ? num(inp.value) : inp.value; });
  $$('#eSizes input[data-k=price]').forEach(inp => inp.onblur = () => { inp.value = num(inp.value) ? num(inp.value).toLocaleString('en-US') : ''; });
  $$('#eSizes [data-rm]').forEach(b => b.onclick = () => { ed.sizes.splice(+b.dataset.rm, 1); renderSizes(); });
}
$$('[data-preset]').forEach(b => b.onclick = () => {
  const [mn, en] = PRESETS[b.dataset.preset], first = ed.sizes.find(s => s.price)?.price || '';
  ed.sizes = mn.map((s, i) => ({ mn: s, en: en[i], price: first })); renderSizes();
});
$('#addSize').onclick = () => { ed.sizes.push({ mn: '', en: '', price: ed.sizes.at(-1)?.price || '' }); renderSizes(); $$('#eSizes input[data-k=mn]').at(-1).focus(); };
$('#applyAll').onclick = () => { const v = num($('#allPrice').value); if (!v) return; ed.sizes.forEach(s => s.price = v); $('#allPrice').value = ''; renderSizes(); };
$('#eSave').addEventListener('click', async () => {
  const f = $('#eForm'), err = m => { $('#eErr').textContent = m; $('#eErr').scrollIntoView({ block: 'nearest' }); };
  $('#eErr').textContent = '';
  if (ed.imgs.includes('…')) return err('Зураг байршиж дуусаагүй байна. Түр хүлээнэ үү.');
  if (!f.nameMn.value.trim()) { f.nameMn.focus(); return err('Монгол нэрээ оруулна уу.'); }
  if (!ed.imgs.length) return err('Дор хаяж 1 зураг нэмнэ үү.');
  const sizes = ed.sizes.map(s => ({ mn: String(s.mn).trim(), en: String(s.en).trim(), price: num(s.price) }));
  if (!sizes.length || sizes.some(s => !s.mn)) return err('Размерын нэрийг бүгдийг бөглөнө үү.');
  if (sizes.some(s => s.price < 100)) return err('Размер бүрийн үнийг оруулна уу.');
  let id = ed.id;
  if (!id) { const base = SUA.slug(f.nameEn.value || f.nameMn.value); id = base; let n = 2; while (products.some(p => p.id === id)) id = base + '-' + n++; }
  const old = products.find(p => p.id === id);
  const doc = { nameMn: f.nameMn.value.trim(), nameEn: f.nameEn.value.trim(), descMn: f.descMn.value.trim(), descEn: f.descEn.value.trim(), cat: f.cat.value,
    imgs: ed.imgs.slice(), sizes: sizes.map(s => s.mn), sizesEn: sizes.map(s => s.en), prices: sizes.map(s => s.price),
    order: old ? old.order : products.reduce((m, p) => Math.max(m, p.order + 1), 0), visible: f.visible.checked };
  const btn = $('#eSave'); busy(btn, true, 'Хадгалж байна…');
  try { await B.saveProduct(id, doc); toast('Хадгаллаа. Сайт дээр 1 минутын дотор шинэчлэгдэнэ.'); closeDrawers(); loadProducts(); }
  catch (e) { err(SUA.friendly(e)); }
  finally { busy(btn, false); }
});
$('#eDel').addEventListener('click', async () => {
  if (!ed.id || !await confirmBox('Устгах уу?', 'Энэ бүтээгдэхүүн бүр мөсөн устна. Зөвхөн түр нуух бол "Сайт дээр харагдана"-г унтраагаарай.', 'Устгах')) return;
  try { await B.deleteProduct(ed.id); toast('Устгалаа'); closeDrawers(); loadProducts(); } catch (e) { toast(SUA.friendly(e)); }
});

// ---------------- orders ----------------
let oF = 'all', oq = '';
const payOf = o => /^Төлөгдсөн/.test(o.status) ? 'paid' : /шалгах/i.test(o.status) ? 'check' : 'unpaid';
const PAYT = { paid: 'Төлөгдсөн', check: 'Төлбөр шалгах', unpaid: 'Төлөгдөөгүй' };
const stOf = o => STAGES.includes(o.stage) ? o.stage : 'Шинэ';
const stCls = s => s === 'Шинэ' ? 's-new' : s === 'Хүргэсэн' ? 's-done' : s === 'Цуцалсан' ? 's-cancel' : '';
const fmtD = d => { const x = new Date(d); return isNaN(x) ? '' : `${String(x.getMonth() + 1).padStart(2, '0')}/${String(x.getDate()).padStart(2, '0')} ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; };
async function loadOrders(quiet) {
  if (!quiet) $('#olist').innerHTML = '<div class="empty">Ачаалж байна…</div>';
  try { orders = await B.orders(); ordersAt = Date.now(); }
  catch (err) { if (!quiet) { $('#oStats').innerHTML = ''; $('#oChips').innerHTML = ''; $('#olist').innerHTML = `<div class="empty"><h3>Захиалга ачаалж чадсангүй</h3>${esc(SUA.friendly(err))}</div>`; } return; }
  const nNew = orders.filter(o => payOf(o) === 'paid' && stOf(o) === 'Шинэ').length + orders.filter(o => payOf(o) === 'check').length;
  $$('#nNew, #tabbar .nbadge').forEach(e => e.textContent = nNew || '');
  if (view === 'orders') renderOrders();
}
$('#oRefresh').addEventListener('click', e => { const b = e.currentTarget; busy(b, true, 'Шинэчилж байна…'); loadOrders().finally(() => busy(b, false)); });
function renderOrders() {
  const paid = orders.filter(o => payOf(o) === 'paid'), now = new Date();
  const month = paid.filter(o => { const d = new Date(o.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && stOf(o) !== 'Цуцалсан'; });
  $('#oStats').innerHTML = `<div class="stat hl"><small>Шинэ (төлөгдсөн)</small><b>${paid.filter(o => stOf(o) === 'Шинэ').length}</b></div>
    <div class="stat"><small>Төлбөр шалгах</small><b>${orders.filter(o => payOf(o) === 'check').length}</b></div>
    <div class="stat"><small>Хүргэлт хүлээж буй</small><b>${paid.filter(o => ['Бэлдэж байна', 'Хүргэлтэд гарсан'].includes(stOf(o))).length}</b></div>
    <div class="stat"><small>Энэ сарын орлого</small><b>${money(month.reduce((a, o) => a + (+o.total || 0), 0))}</b></div>`;
  const real = o => payOf(o) !== 'unpaid';
  const chips = [['all', 'Бүгд', orders.length], ...STAGES.map(s => [s, s, orders.filter(o => real(o) && stOf(o) === s).length]), ['check', 'Төлбөр шалгах', orders.filter(o => payOf(o) === 'check').length], ['unpaid', 'Төлөгдөөгүй', orders.filter(o => payOf(o) === 'unpaid').length]];
  $('#oChips').innerHTML = chips.map(([k, l, n]) => `<button class="chip ${oF === k ? 'on' : ''}" data-f="${k}">${l} <em>${n}</em></button>`).join('');
  $$('#oChips .chip').forEach(c => c.onclick = () => { oF = c.dataset.f; renderOrders(); });
  const list = orders.filter(o => (oF === 'all' || (oF === 'check' ? payOf(o) === 'check' : oF === 'unpaid' ? payOf(o) === 'unpaid' : real(o) && stOf(o) === oF))
    && (!oq || [o.code, o.name, o.phone].join(' ').toLowerCase().includes(oq)));
  $('#olist').innerHTML = list.length ? list.map(o => `<div class="orow" data-c="${esc(o.code)}">
    <div class="oc"><b>${esc(o.code)}</b><small>${fmtD(o.date)}</small></div>
    <div class="ow"><b>${esc(o.name)}</b><small>${esc(o.phone)} · ${esc(o.method)}</small></div>
    <div class="oi">${esc(o.items)}</div>
    <div class="ot">${money(o.total)}</div>
    <div class="ob"><span class="badge b-${payOf(o)}">${PAYT[payOf(o)]}</span></div>
    <div class="os"><select class="stage ${stCls(stOf(o))}" aria-label="Явц">${STAGES.map(s => `<option ${s === stOf(o) ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
  </div>`).join('') : `<div class="empty">${orders.length ? 'Энэ шүүлтүүрт захиалга алга.' : 'Одоогоор захиалга алга.'}</div>`;
  $$('.orow').forEach(r => {
    const o = orders.find(x => x.code === r.dataset.c);
    r.onclick = e => { if (!e.target.closest('select')) openOrder(o); };
    const sel = r.querySelector('select'); sel.onclick = e => e.stopPropagation();
    sel.onchange = () => setStage(o, sel.value);
  });
}
$('#oq').addEventListener('input', e => { oq = e.target.value.trim().toLowerCase(); renderOrders(); });
async function setStage(o, s) {
  const prev = o.stage; o.stage = s; renderOrders(); if ($('#odetail').classList.contains('on')) openOrder(o);
  try { await B.setStage(o.code, s); toast(`${o.code} → ${s}`); loadOrders(true); }
  catch (err) { o.stage = prev; renderOrders(); toast(SUA.friendly(err)); }
}
function openOrder(o) {
  const pay = payOf(o), tel = p => p ? `<a href="tel:+976${esc(p)}">${icon('phone')}${esc(p)}</a>` : '—';
  $('#odTitle').textContent = o.code;
  $('#odBody').innerHTML = `<div class="odh"><span class="badge b-${pay}">${esc(o.status)}</span><span class="tot">${money(o.total)}</span></div>
    <p class="label">Явц</p><div class="steps">${STAGES.map(s => `<button class="${s === stOf(o) ? 'on' : ''}" data-s="${s}">${s}</button>`).join('')}</div>
    ${pay !== 'paid' ? `<div class="payfix"><b>${pay === 'check' ? 'Үйлчлүүлэгч дансаар шилжүүлсэн гэж мэдэгдсэн' : 'Төлбөр ороогүй байна'}</b>
      <p>Дансаа шалгаад гүйлгээний утга <b>${esc(o.code)} ${esc(o.name)} ${esc(o.phone)}</b> бүхий орлого байвал баталгаажуулна. Үйлчлүүлэгчид имэйл очно.</p>
      <button class="btn primary sm" id="odPaid">Төлбөр орсон — баталгаажуулах</button></div>` : ''}
    <dl class="dl" style="margin-top:18px">
      <div><dt>Огноо</dt><dd>${esc(new Date(o.date).toLocaleString('mn-MN'))}</dd></div>
      <div><dt>Нэр</dt><dd>${esc(o.name)}</dd></div>
      <div><dt>Утас</dt><dd>${tel(o.phone)}${o.phone2 ? ' &nbsp; ' + tel(o.phone2) : ''}</dd></div>
      <div><dt>Имэйл</dt><dd>${o.email ? `<a href="mailto:${esc(o.email)}">${esc(o.email)}</a>` : '—'}</dd></div>
      <div><dt>Бараа</dt><dd>${String(o.items).split(', ').map(esc).join('<br>')}</dd></div>
      <div><dt>Барааны үнэ</dt><dd>${money(o.sub)}</dd></div>
      <div><dt>Хүргэлт</dt><dd>${typeof o.ship === 'number' ? (o.ship ? money(o.ship) : 'Үнэгүй') : esc(o.ship)}</dd></div>
      <div><dt>Хүлээн авах</dt><dd>${esc(o.method)}</dd></div>
      ${o.address ? `<div><dt>Хаяг</dt><dd>${esc(o.district)}, ${esc(o.address)}</dd></div>` : ''}
      ${o.note ? `<div><dt>Тэмдэглэл</dt><dd>${esc(o.note)}</dd></div>` : ''}
    </dl>`;
  $$('#odBody [data-s]').forEach(b => b.onclick = () => setStage(o, b.dataset.s));
  $('#odPaid') && ($('#odPaid').onclick = async e => {
    if (!await confirmBox('Төлбөр орсон уу?', `${o.code} — ${money(o.total)}. Дансандаа орлого орсныг шалгасан бол баталгаажуулна.`, 'Баталгаажуулах')) return;
    busy(e.target, true);
    try { await B.markPaid(o.code); o.status = 'Төлөгдсөн ✓ (данс)'; toast('Баталгаажлаа'); openOrder(o); loadOrders(true).then(() => view === 'orders' && renderOrders()); }
    catch (err) { toast(SUA.friendly(err)); busy(e.target, false); }
  });
  openDrawer('odetail');
}
// 60 сек тутам захиалгыг шинэчилнэ (шинэ захиалгын тэмдэг)
setInterval(() => { if (me && !document.hidden) loadOrders(true); }, 60000);

// ---------------- settings ----------------
const TL = { 'hero.label': 'Нүүр — жижиг гарчиг', 'hero.title': 'Нүүр — том гарчиг (*үг* = алтан налуу, Enter = шинэ мөр)', 'hero.lead': 'Нүүр — тайлбар',
  'about.title': 'Бидний тухай — гарчиг', 'about.p1': 'Бидний тухай — 1-р догол', 'about.p2': 'Бидний тухай — 2-р догол', 'fam.title': 'Гэр бүлийн сет — гарчиг', 'fam.p': 'Гэр бүлийн сет — тайлбар' };
let tl = 'mn';
async function loadSettings() {
  $('#setForm').innerHTML = '<div class="empty">Ачаалж байна…</div>';
  try { settings = await B.getSettings(); } catch (err) { $('#setForm').innerHTML = `<div class="empty">${esc(SUA.friendly(err))}</div>`; return; }
  renderSettings();
}
const fld = (name, label, v, extra = '') => `<label class="fld"><span>${label}</span><input name="${name}" value="${esc(v ?? '')}" ${extra}></label>`;
function renderSettings() {
  const s = settings, b = s.branch, k = s.bank;
  $('#setForm').innerHTML = `
    <div class="card"><h3>Хүргэлт</h3>${fld('shipUB', 'Улаанбаатар доторх хүргэлтийн үнэ (₮)', s.shipUB, 'inputmode="numeric"')}<p class="hint">Орон нутаг = "Унаанд тохирно", очиж авах = үнэгүй.</p></div>
    <div class="card"><h3>Данс</h3><p class="hint">QPay ажиллахгүй үед үйлчлүүлэгч энэ данс руу шилжүүлнэ.</p>${fld('bank.name', 'Банк', k.name)}${fld('bank.account', 'Дансны дугаар', k.account)}${fld('bank.holder', 'Данс эзэмшигч', k.holder)}</div>
    <div class="card full"><h3>Очиж авах салбар</h3><div class="two">${fld('branch.name', 'Нэр', b.name)}${fld('branch.phone', 'Утас (8 орон)', b.phone, 'inputmode="numeric" maxlength="8"')}</div>
      ${fld('branch.address', 'Хаяг', b.address)}<div class="two">${fld('branch.hours', 'Цагийн хуваарь', b.hours)}${fld('branch.map', 'Google Maps холбоос', b.map, 'placeholder="https://maps.app.goo.gl/…"')}</div></div>
    <div class="card full"><h3>Сайтын текст</h3>
      <div class="ltabs"><button type="button" class="chip ${tl === 'mn' ? 'on' : ''}" data-l="mn">Монгол</button><button type="button" class="chip ${tl === 'en' ? 'on' : ''}" data-l="en">English</button></div>
      ${['mn', 'en'].map(l => `<div class="texts ${l === tl ? '' : 'hide'}" data-tl="${l}">${SU.TEXT_KEYS.map(key => `<label class="fld"><span>${TL[key]}</span><textarea name="t.${l}.${key}" rows="${key.includes('.p') || key.endsWith('lead') ? 4 : 2}">${esc(s.texts[l][key] || '')}</textarea></label>`).join('')}</div>`).join('')}
    </div>`;
  $$('.ltabs .chip').forEach(c => c.onclick = () => { tl = c.dataset.l; $$('.ltabs .chip').forEach(x => x.classList.toggle('on', x === c)); $$('.texts').forEach(t => t.classList.toggle('hide', t.dataset.tl !== tl)); });
}
$('#saveSet').addEventListener('click', async e => {
  const f = $('#setForm'), g = n => f.elements[n] ? f.elements[n].value.trim() : '';
  if (!f.elements.shipUB) return;
  const phone = g('branch.phone').replace(/\D/g, '');
  if (phone && phone.length !== 8) return toast('Салбарын утас 8 оронтой байна.');
  const texts = { mn: {}, en: {} };
  ['mn', 'en'].forEach(l => SU.TEXT_KEYS.forEach(k => texts[l][k] = g(`t.${l}.${k}`)));
  const s = { shipUB: num(g('shipUB')), branch: { name: g('branch.name'), address: g('branch.address'), hours: g('branch.hours'), phone, map: g('branch.map') },
    bank: { name: g('bank.name'), account: g('bank.account'), holder: g('bank.holder') }, texts };
  busy(e.target, true, 'Хадгалж байна…');
  try { await B.saveSettings(s); settings = s; toast('Хадгаллаа. Сайт дээр 1 минутын дотор шинэчлэгдэнэ.'); }
  catch (err) { toast(SUA.friendly(err)); }
  finally { busy(e.target, false); }
});

// ---------------- staff ----------------
async function loadStaff() {
  $('#slist').innerHTML = 'Ачаалж байна…';
  let list; try { list = await B.listStaff(); } catch (err) { $('#slist').textContent = SUA.friendly(err); return; }
  list.sort((a, b) => (a.role === 'owner' ? 0 : 1) - (b.role === 'owner' ? 0 : 1));
  $('#slist').innerHTML = list.map(s => { const self = s.email === me.email, lock = self || s.fixed; return `<div class="srow" data-e="${esc(s.email)}">
    <span class="av">${esc((s.name || s.email)[0].toUpperCase())}</span>
    <span><b>${esc(s.name || '—')}${self ? ' (та)' : ''}</b><small>${esc(s.email)}</small></span>
    <select class="stage" ${lock ? 'disabled' : ''}><option value="staff" ${s.role === 'staff' ? 'selected' : ''}>Ажилтан</option><option value="owner" ${s.role === 'owner' ? 'selected' : ''}>Эзэн</option></select>
    ${lock ? '<span></span>' : `<button class="ib" data-rm title="Хасах">${icon('x')}</button>`}</div>`; }).join('');
  $$('.srow').forEach(r => {
    const email = r.dataset.e, sel = r.querySelector('select'), rm = r.querySelector('[data-rm]');
    sel.onchange = async () => { try { await B.updateStaff(email, { role: sel.value }); toast('Эрх солигдлоо'); } catch (err) { toast(SUA.friendly(err)); loadStaff(); } };
    rm && (rm.onclick = async () => { if (!await confirmBox('Хасах уу?', email + ' админ самбарт нэвтрэх эрхээ алдана.', 'Хасах')) return; try { await B.removeStaff(email); toast('Хаслаа'); loadStaff(); } catch (err) { toast(SUA.friendly(err)); } });
  });
}
$('#genPw').addEventListener('click', () => { const c = 'abcdefghjkmnpqrstuvwxyz23456789'; $('#addStaff').password.value = Array.from(crypto.getRandomValues(new Uint8Array(10)), x => c[x % c.length]).join(''); });
$('#addStaff').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, btn = f.querySelector('button.primary'); $('#staffErr').textContent = '';
  if (!f.name.value.trim()) return $('#staffErr').textContent = 'Нэрээ оруулна уу.';
  if (f.password.value.length < 6) return $('#staffErr').textContent = 'Түр нууц үг хамгийн багадаа 6 тэмдэгт.';
  busy(btn, true, 'Нэмж байна…');
  try {
    const r = await B.addStaff({ email: f.email.value, name: f.name.value.trim(), role: f.role.value, password: f.password.value });
    toast(r && r.existed ? 'Эрх нэмэгдлээ. Тэр хүн өөрийн одоогийн нууц үгээр нэвтэрнэ.' : `Нэмлээ. ${f.email.value} / ${f.password.value} гэж дамжуулаарай.`);
    f.reset(); loadStaff();
  } catch (err) { $('#staffErr').textContent = SUA.friendly(err); }
  finally { busy(btn, false); }
});
})();
