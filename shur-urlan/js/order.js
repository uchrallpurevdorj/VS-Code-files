(() => {
const { FB, t, img, prod, sizesOf, esc, cart, toast, applyLang, initChrome, hooks, store, S, $, $$ } = SU;
const form = $('#form');
let view = 'form', order = null;
const draft = store.get('draft', {});

function step(n) { $$('#steps li').forEach((li, i) => { li.classList.toggle('on', i <= n); li.classList.toggle('cur', i === n); }); }
function setView(v) {
  view = v;
  const empty = !cart.items.length && v !== 'done';
  $('#empty').hidden = !empty; form.hidden = empty || v === 'done'; $('#mbar').hidden = empty || v === 'done';
  $('#done').hidden = v !== 'done';
  step(v === 'done' ? 2 : empty ? 0 : 1);
  scrollTo({ top: 0, behavior: 'smooth' });
}

function renderItems() {
  const it = cart.items;
  if (!it.length && view !== 'done') { setView('form'); return; }
  $('#items').innerHTML = it.map((b, i) => { const p = prod(b.id); return `<div class="oitem">
    <img src="${img(p.imgs[0])}" alt="">
    <div class="oi-main"><b>${esc(p[S.lang][0])}</b><small>${t('cats')[p.cat]}</small>
      <div class="oi-ctl">
        <label class="sel"><span>${t('size')}</span><select data-k="${i}">${sizesOf(p).map((s, k) => `<option value="${k}"${k === b.k ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
        <div class="qty"><button type="button" data-dq="${i}" aria-label="-">−</button><span>${b.q}</span><button type="button" data-iq="${i}" aria-label="+">+</button></div>
      </div></div>
    <button type="button" class="rm" data-rm="${i}" aria-label="${t('remove')}">×</button></div>`; }).join('');
  const n = cart.count();
  $('#itemCount').textContent = `${n} ${t('pcs')}`;
  $('#sumCount').textContent = `${n} ${t('pcs')}`;
  $('#mbarCount').textContent = `${n} ${t('pcs')}`;
  $('#stack').innerHTML = it.slice(0, 4).map(b => `<img src="${img(prod(b.id).imgs[0])}" alt="">`).join('') + (it.length > 4 ? `<span>+${it.length - 4}</span>` : '');
  $$('[data-k]').forEach(s => s.addEventListener('change', () => { cart.setK(+s.dataset.k, +s.value); renderItems(); }));
  $$('[data-rm]').forEach(b => b.addEventListener('click', () => { cart.setQ(+b.dataset.rm, 0); renderItems(); }));
  $$('[data-dq]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.dq; cart.setQ(i, cart.items[i].q - 1); renderItems(); }));
  $$('[data-iq]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.iq; cart.setQ(i, cart.items[i].q + 1); renderItems(); }));
}
function renderDistricts() {
  const sel = $('#district'), v = sel.value || draft.district || '';
  sel.innerHTML = `<option value="">${t('o.choose')}</option>` + t('districts').map((d, i) => `<option value="${i}">${d}</option>`).join('');
  sel.value = v;
}

// form state
['name', 'phone', 'phone2', 'address', 'note', 'district'].forEach(n => { if (draft[n] != null) form.elements[n].value = draft[n]; });
if (draft.method) form.elements.method.value = draft.method;
const isDeliv = () => form.elements.method.value === 'deliv';
function syncMethod() { $('#addr').classList.toggle('hide', !isDeliv()); $$('.rcard').forEach(r => r.classList.toggle('on', r.querySelector('input').checked)); }
form.addEventListener('input', e => {
  const el = e.target;
  if (el.type === 'tel') el.value = el.value.replace(/\D/g, "").replace(/^976(?=\d{8}$)/, "").slice(0, 8);
  const d = {}; ['name', 'phone', 'phone2', 'address', 'note', 'district', 'method'].forEach(n => d[n] = form.elements[n].value); store.set('draft', d);
  if (el.name) clearErr(el.name);
  if (el.name === 'method') syncMethod();
});
form.addEventListener('change', e => { if (e.target.name === 'method') syncMethod(); });

function setErr(n, on) {
  const em = $(`[data-err="${n}"]`); if (!em) return;
  em.textContent = on ? t('o.e.' + n) : ''; em.closest('.fld').classList.toggle('bad', on);
}
function clearErr(n) { setErr(n, false); if (!$$('.fld.bad').length) $('#topErr').textContent = ''; }
function validate() {
  const f = form.elements, bad = [];
  if (f.name.value.trim().length < 2) bad.push('name');
  if (!/^\d{8}$/.test(f.phone.value)) bad.push('phone');
  if (isDeliv()) { if (f.district.value === '') bad.push('district'); if (f.address.value.trim().length < 4) bad.push('address'); }
  ['name', 'phone', 'district', 'address'].forEach(n => setErr(n, bad.includes(n)));
  $('#topErr').textContent = bad.length ? t('o.e.top') : '';
  if (bad.length) { const first = form.elements[bad[0]]; first.focus({ preventScroll: true }); first.closest('.fld').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  return !bad.length;
}

function makeCode() { const d = new Date(), p = n => String(n).padStart(2, '0'); return `SU-${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`; }
function message() {
  const f = order.f, lines = [`${t('o.msg')} · ${order.code}`, ''];
  order.items.forEach((b, i) => { const p = prod(b.id); lines.push(`${i + 1}. ${p[S.lang][0]} — ${t('size')}: ${sizesOf(p)[b.k]} × ${b.q}`); });
  lines.push('', `${t('o.who')}: ${f.name}`, `${t('o.phone')}: ${f.phone}${f.phone2 ? ', ' + f.phone2 : ''}`);
  lines.push(f.method === 'deliv' ? `${t('o.where')}: ${t('districts')[f.district]}, ${f.address}` : `${t('o.where')}: ${t('o.pickup')}`);
  if (f.note) lines.push(`${t('o.note').replace(/ \(.*\)/, '')}: ${f.note}`);
  return lines.join('\n');
}
function renderDone() {
  if (!order) return;
  $('#code').textContent = order.code;
  const f = order.f;
  $('#receipt').innerHTML = `<div class="r-items">${order.items.map(b => { const p = prod(b.id); return `<div class="r-it"><img src="${img(p.imgs[0])}" alt=""><span><b>${esc(p[S.lang][0])}</b><small>${t('size')}: ${sizesOf(p)[b.k]} · ${b.q} ${t('pcs')}</small></span></div>`; }).join('')}</div>
    <dl><div><dt>${t('o.who')}</dt><dd>${esc(f.name)} · +976 ${esc(f.phone)}</dd></div>
    <div><dt>${t('o.where')}</dt><dd>${f.method === 'deliv' ? esc(t('districts')[f.district] + ', ' + f.address) : t('o.pickup')}</dd></div>
    ${f.note ? `<div><dt>${t('o.note').replace(/ \(.*\)/, '')}</dt><dd>${esc(f.note)}</dd></div>` : ''}</dl>`;
}
form.addEventListener('submit', e => {
  e.preventDefault();
  if (!cart.items.length || !validate()) return;
  const f = {}; ['name', 'phone', 'phone2', 'address', 'note', 'district', 'method'].forEach(n => f[n] = form.elements[n].value.trim());
  order = { code: makeCode(), items: cart.items.map(b => ({ ...b })), f };
  store.set('lastOrder', order);
  renderDone(); setView('done');
});
async function copy() { try { await navigator.clipboard.writeText(message()); toast(t('o.copied')); return true; } catch (e) { return false; } }
$('#sendBtn').addEventListener('click', async () => { await copy(); window.open(`https://m.me/${FB}?text=${encodeURIComponent(message())}`, '_blank', 'noopener'); });
$('#copyBtn').addEventListener('click', copy);
$('#editBtn').addEventListener('click', () => setView('form'));
$('#clearBtn').addEventListener('click', () => { cart.clear(); store.set('draft', { name: form.elements.name.value, phone: form.elements.phone.value }); order = null; location.href = '../'; });

hooks.push(() => { renderDistricts(); renderItems(); renderDone(); syncMethod(); });
initChrome(); applyLang(); setView('form');
})();
