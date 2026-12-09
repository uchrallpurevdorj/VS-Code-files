(() => {
const { FB, CFG, priceOf, money, shipOf, COUNTRY, t, img, prod, sizesOf, esc, cart, toast, applyLang, initChrome, hooks, store, S, $, $$ } = SU;
const form = $('#form');
const FIELDS = ['name', 'phone', 'phone2', 'email', 'address', 'note', 'district', 'method'];
let view = 'form', order = store.get('pending', null), poll = null;
const draft = store.get('draft', {});

// ---------- views ----------
function step(n) { $$('#steps li').forEach((li, i) => { li.classList.toggle('on', i <= n); li.classList.toggle('cur', i === n); }); }
function setView(v) {
  view = v;
  const empty = !cart.items.length && v === 'form';
  $('#empty').hidden = !empty;
  form.hidden = empty || v !== 'form';
  $('#mbar').hidden = empty || v !== 'form';
  $('#pay').hidden = v !== 'pay';
  $('#done').hidden = v !== 'done';
  step(v === 'done' ? 3 : v === 'pay' ? 2 : empty ? 0 : 1);
  scrollTo({ top: 0, behavior: v === 'form' ? 'smooth' : 'auto' });
}

// ---------- totals ----------
const isDeliv = () => form.elements.method.value === 'deliv';
function totals(items = cart.items, method = form.elements.method.value, district = form.elements.district.value) {
  const sub = items.reduce((a, b) => a + priceOf(prod(b.id), b.k) * b.q, 0);
  const ship = shipOf(method, district);
  return { sub, ship, total: sub + (ship || 0) };
}
const shipTxt = s => s === null ? t('o.shipcountry') : s === 0 ? t('o.shipfree') : money(s);
function renderTotals() {
  const { sub, ship, total } = totals(), n = cart.count();
  $('#sumCount').textContent = `${n} ${t('pcs')}`;
  $('#itemCount').textContent = `${n} ${t('pcs')}`;
  $('#sumSub').textContent = money(sub);
  $('#sumShip').textContent = shipTxt(ship);
  $('#sumShip').classList.toggle('muted', ship === null);
  $('#sumTotal').textContent = money(total);
  $('#mbarCount').textContent = `${n} ${t('pcs')} · ${t('o.total')}`;
  $('#mbarTotal').textContent = money(total);
}

function renderItems() {
  const it = cart.items;
  if (!it.length && view === 'form') setView('form');
  $('#items').innerHTML = it.map((b, i) => { const p = prod(b.id); return `<div class="oitem">
    <img src="${img(p.imgs[0])}" alt="">
    <div class="oi-main"><div class="oi-top"><b>${esc(p[S.lang][0])}</b><span class="oi-price">${money(priceOf(p, b.k) * b.q)}</span></div><small>${t('cats')[p.cat]} · ${money(priceOf(p, b.k))}</small>
      <div class="oi-ctl">
        <label class="sel"><span>${t('size')}</span><select data-k="${i}">${sizesOf(p).map((s, k) => `<option value="${k}"${k === b.k ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
        <div class="qty"><button type="button" data-dq="${i}" aria-label="-">−</button><span>${b.q}</span><button type="button" data-iq="${i}" aria-label="+">+</button></div>
      </div></div>
    <button type="button" class="rm" data-rm="${i}" aria-label="${t('remove')}">×</button></div>`; }).join('');
  $('#stack').innerHTML = it.slice(0, 4).map(b => `<img src="${img(prod(b.id).imgs[0])}" alt="">`).join('') + (it.length > 4 ? `<span>+${it.length - 4}</span>` : '');
  $$('[data-k]').forEach(s => s.addEventListener('change', () => { cart.setK(+s.dataset.k, +s.value); renderItems(); }));
  $$('[data-rm]').forEach(b => b.addEventListener('click', () => { cart.setQ(+b.dataset.rm, 0); renderItems(); }));
  $$('[data-dq]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.dq; cart.setQ(i, cart.items[i].q - 1); renderItems(); }));
  $$('[data-iq]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.iq; cart.setQ(i, cart.items[i].q + 1); renderItems(); }));
  renderTotals();
}
function renderDistricts() {
  const sel = $('#district'), v = sel.value || draft.district || '';
  sel.innerHTML = `<option value="">${t('o.choose')}</option>` + t('districts').map((d, i) => `<option value="${i}">${d}</option>`).join('');
  sel.value = v;
}

// ---------- form ----------
FIELDS.forEach(n => { if (draft[n] != null && n !== 'method' && n !== 'district') form.elements[n].value = draft[n]; });
if (draft.method) form.elements.method.value = draft.method;
function branchHtml() {
  const b = CFG.BRANCH || {}, pin = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  const row = (k, v) => v ? `<div><dt>${t(k)}</dt><dd>${v}</dd></div>` : '';
  return `<div class="br-h">${pin}<span><small>${t('b.title')}</small><b>${esc(b.name || 'Шүр урлан')}</b></span></div>
    <dl>${row('b.addr', esc(b.address || ''))}${row('b.hours', esc(b.hours || ''))}${row('b.phone', b.phone ? `<a href="tel:+976${esc(b.phone)}">+976 ${esc(b.phone)}</a>` : '')}</dl>
    <div class="br-a">${b.map ? `<a class="btn-o" href="${esc(b.map)}" target="_blank" rel="noopener">${t('b.map')} ↗</a>` : ''}<a class="btn-o" href="https://m.me/${FB}" target="_blank" rel="noopener">${t('b.msg')} ↗</a></div>
    <p class="br-n">${t('b.note')}</p>`;
}
function syncMethod() { $('#addr').classList.toggle('hide', !isDeliv()); const br = $('#branch'); br.classList.toggle('hide', isDeliv()); if (!isDeliv()) br.innerHTML = branchHtml(); $$('.rcard').forEach(r => r.classList.toggle('on', r.querySelector('input').checked)); renderTotals(); }
function saveDraft() { const d = {}; FIELDS.forEach(n => d[n] = form.elements[n].value); store.set('draft', d); }
form.addEventListener('input', e => {
  const el = e.target;
  if (el.type === 'tel') el.value = el.value.replace(/\D/g, '').replace(/^976(?=\d{8}$)/, '').slice(0, 8);
  saveDraft();
  if (el.name) clearErr(el.name);
});
form.addEventListener('change', e => { saveDraft(); if (e.target.name === 'method' || e.target.name === 'district') { clearErr(e.target.name); syncMethod(); } });

function setErr(n, on) {
  const em = $(`[data-err="${n}"]`); if (!em) return;
  em.textContent = on ? t('o.e.' + (n === 'address' ? 'addr' : n)) : ''; em.closest('.fld').classList.toggle('bad', on);
}
function clearErr(n) { setErr(n, false); if (!$$('.fld.bad').length) $('#topErr').textContent = ''; }
function validate() {
  const f = form.elements, bad = [];
  if (f.name.value.trim().length < 2) bad.push('name');
  if (!/^\d{8}$/.test(f.phone.value)) bad.push('phone');
  if (f.email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim())) bad.push('email');
  if (isDeliv()) { if (f.district.value === '') bad.push('district'); if (f.address.value.trim().length < 4) bad.push('address'); }
  ['name', 'phone', 'email', 'district', 'address'].forEach(n => setErr(n, bad.includes(n)));
  $('#topErr').textContent = bad.length ? t('o.e.top') : '';
  if (bad.length) { const first = f[bad[0]]; first.focus({ preventScroll: true }); first.closest('.fld').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  return !bad.length;
}

// ---------- API ----------
async function api(body) {
  if (!CFG.API_URL) return null; // тест горим
  const r = await fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'error');
  return j;
}
function localCode() { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = 'SU'; for (let i = 0; i < 4; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!cart.items.length || !validate()) return;
  if (form.elements.website.value) return; // bot
  const f = {}; FIELDS.forEach(n => f[n] = form.elements[n].value.trim());
  const items = cart.items.map(b => ({ ...b }));
  const tt = totals(items, f.method, f.district);
  const body = {
    action: 'create', items: items.map(b => ({ id: b.id, k: b.k, q: b.q })), name: f.name, phone: f.phone, phone2: f.phone2, email: f.email,
    method: f.method, district: f.method === 'deliv' ? SU.mnDistricts[f.district] : '', countryside: f.method === 'deliv' && String(f.district) === String(COUNTRY),
    address: f.method === 'deliv' ? f.address : '', note: f.note, total: tt.total,
  };
  const btns = $$('[type=submit]'); btns.forEach(b => { b.disabled = true; b.dataset.t = b.textContent; b.textContent = t('o.sending'); });
  let res;
  try { res = await api(body); }
  catch (err) {
    console.error('SU API', err); $('#topErr').textContent = t('o.e.api');
    btns.forEach(b => { b.disabled = false; b.textContent = b.dataset.t; }); return;
  }
  btns.forEach(b => { b.disabled = false; b.textContent = b.dataset.t; });
  order = { code: res ? res.code : localCode(), items, f, ...tt, total: res && res.total ? res.total : tt.total,
    test: !res, qpay: res && res.qpay || null, at: new Date().toISOString() };
  store.set('pending', order);
  openPay();
});

// ---------- pay ----------
function sumHtml(o) {
  return `<div class="r-items">${o.items.map(b => { const p = prod(b.id); return `<div class="r-it"><img src="${img(p.imgs[0])}" alt=""><span><b>${esc(p[S.lang][0])}</b><small>${t('size')}: ${sizesOf(p)[b.k]} · ${b.q} ${t('pcs')}</small></span><em>${money(priceOf(p, b.k) * b.q)}</em></div>`; }).join('')}</div>
    <dl class="money"><div><dt>${t('o.price')}</dt><dd>${money(o.sub)}</dd></div><div><dt>${t('o.ship')}</dt><dd>${shipTxt(o.ship)}</dd></div>
    <div class="tot"><dt>${o.state === 'paid' ? t('d.paidl') : t('o.total')}</dt><dd>${money(o.total)}</dd></div></dl>
    <dl class="who"><div><dt>${t('o.who')}</dt><dd>${esc(o.f.name)} · +976 ${esc(o.f.phone)}</dd></div>
    <div><dt>${t('o.where')}</dt><dd>${o.f.method === 'deliv' ? esc(t('districts')[o.f.district] + ', ' + o.f.address) : t('o.pickup') + (CFG.BRANCH && CFG.BRANCH.address ? ' — ' + esc(CFG.BRANCH.address) : '')}</dd></div>
    ${o.f.note ? `<div><dt>${t('o.note').replace(/ \(.*\)/, '')}</dt><dd>${esc(o.f.note)}</dd></div>` : ''}</dl>`;
}
const memo = () => `${order.code} ${order.f.name} ${order.f.phone}`;
function renderPay() {
  if (!order || order.state) return;
  $('#pCode').textContent = order.code;
  $('#pAmount').textContent = money(order.total);
  $('#pShipNote').hidden = order.ship !== null;
  $('#paySum').innerHTML = `<h3>${t('o.sum')}</h3>` + sumHtml(order);
  $('#pMemo').textContent = memo();
  $('#helpLink').href = `https://m.me/${FB}?text=${encodeURIComponent(t('o.code') + ': ' + order.code)}`;
  const b = CFG.BANK || {};
  $('#bankRows').innerHTML = [[t('p.bank'), b.name], [t('p.acc'), b.account], [t('p.holder'), b.holder]].filter(r => r[1])
    .map(r => `<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('');
  $('#pTest').hidden = !order.test;
  $('#qpayBox').hidden = !order.qpay;
  $('#manualPay').hidden = order.test || !!order.qpay;
}
function openPay() {
  renderPay(); setView('pay');
  if (order.qpay) showQpay(order.qpay);
}
function showQpay(q) {
  const desk = matchMedia('(hover: hover) and (pointer: fine)').matches && innerWidth > 960 && !!q.qr_image;
  $('#qpayBox').classList.toggle('desk', desk);
  $('#qHint').textContent = t(desk ? 'p.qdesk' : 'p.qhead');
  $('#qpayBanks').innerHTML = (q.urls || []).map(u => `<a class="bank-app" href="${esc(u.link)}"><img src="${esc(u.logo)}" alt="" loading="lazy"><span>${esc(u.description || u.name)}</span></a>`).join('');
  if (q.qr_image) $('#qpayQr').src = 'data:image/png;base64,' + q.qr_image;
  clearInterval(poll); let tries = 0;
  poll = setInterval(async () => {
    if (++tries > 240 || view !== 'pay') { clearInterval(poll); return; }
    try { const r = await api({ action: 'check', code: order.code }); if (r && r.paid) { clearInterval(poll); finish('paid'); } } catch (_) {}
  }, 5000);
}
$('#testPay').addEventListener('click', () => finish('paid'));
$('#paidChk').addEventListener('change', e => { $('#finishBtn').disabled = !e.target.checked; });
$('#finishBtn').addEventListener('click', async () => {
  $('#finishBtn').disabled = true;
  try { await api({ action: 'paid', code: order.code }); } catch (_) { /* мөр Sheet-д бий */ }
  finish('check');
});
$('#memoCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(memo()); toast(t('p.copied')); } catch (_) {} });
$('#editBtn').addEventListener('click', () => { clearInterval(poll); order = null; store.set('pending', null); setView('form'); });

// ---------- done ----------
function finish(state) {
  clearInterval(poll);
  order.state = state;
  store.set('lastOrder', order); store.set('pending', null);
  cart.clear();
  store.set('draft', { name: order.f.name, phone: order.f.phone, email: order.f.email });
  renderDone(); setView('done');
}
function renderDone() {
  if (!order || !order.state) return;
  const o = order, paid = o.state === 'paid';
  $('#dTitle').textContent = t(paid ? 'd.paid' : 'd.check');
  $('#dText').textContent = t(paid ? 'd.paidd' : 'd.checkd') + (o.f.email && paid && !o.test ? ' ' + t('d.mail') : '');
  $('#code').textContent = o.code;
  $('#receipt').innerHTML = sumHtml(o);
}
$('#sendBtn').addEventListener('click', () => {
  const o = order, lines = [`${t('o.code')}: ${o.code}`, ...o.items.map(b => { const p = prod(b.id); return `${p[S.lang][0]} (${sizesOf(p)[b.k]}) × ${b.q}`; }), `${t('o.total')}: ${money(o.total)}`];
  window.open(`https://m.me/${FB}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
});

hooks.push(() => { renderDistricts(); renderItems(); syncMethod(); renderPay(); renderDone(); if (view === 'pay' && order?.qpay) $('#qHint').textContent = t($('#qpayBox').classList.contains('desk') ? 'p.qdesk' : 'p.qhead'); });
initChrome(); applyLang();
if (order && !order.state) openPay(); else { order = null; setView('form'); }
})();
