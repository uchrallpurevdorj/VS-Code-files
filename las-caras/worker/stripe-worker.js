// Las Caras demo: creates a Stripe Checkout Session (TEST mode).
// Cloudflare Worker. Secret: STRIPE_SECRET_KEY (sk_test_...) set in Worker -> Settings -> Variables and secrets.
const ALLOWED = ['https://uchralpurevdorj.com', 'http://localhost:8765'];

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED.includes(origin) ? origin : ALLOWED[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return new Response('Not found', { status: 404, headers: cors });
    if (!ALLOWED.includes(origin)) return new Response('Forbidden', { status: 403, headers: cors });

    let b;
    try { b = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400, cors); }
    const items = Array.isArray(b.items) ? b.items.slice(0, 40) : [];
    if (!items.length) return json({ error: 'Empty cart' }, 400, cors);

    const lines = [];
    for (const it of items) {
      const cents = Math.round(Number(it.unit) * 100), qty = Math.floor(Number(it.qty));
      if (!(cents > 0 && cents <= 20000) || !(qty > 0 && qty <= 50)) return json({ error: 'Bad item' }, 400, cors);
      lines.push({ name: String(it.name).slice(0, 80), desc: (it.opts || []).join(' · ').slice(0, 200), cents, qty });
    }
    for (const [name, v] of [['Estimated tax', b.tax], ['Tip', b.tip], ['Delivery', b.delivery]]) {
      const cents = Math.round(Number(v) * 100);
      if (cents > 0 && cents <= 20000) lines.push({ name, desc: '', cents, qty: 1 });
    }

    const p = new URLSearchParams();
    p.set('mode', 'payment');
    p.set('success_url', 'https://uchralpurevdorj.com/las-caras/checkout/?paid=1');
    p.set('cancel_url', 'https://uchralpurevdorj.com/las-caras/checkout/?canceled=1');
    p.set('payment_intent_data[description]', 'Las Caras demo order (test mode)');
    lines.forEach((l, i) => {
      p.set(`line_items[${i}][quantity]`, String(l.qty));
      p.set(`line_items[${i}][price_data][currency]`, 'usd');
      p.set(`line_items[${i}][price_data][unit_amount]`, String(l.cents));
      p.set(`line_items[${i}][price_data][product_data][name]`, l.name);
      if (l.desc) p.set(`line_items[${i}][price_data][product_data][description]`, l.desc);
    });

    const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: p,
    });
    const s = await r.json();
    if (!r.ok) return json({ error: s.error?.message || 'Stripe error' }, 502, cors);
    return json({ url: s.url }, 200, cors);
  },
};

const json = (o, status, h) => new Response(JSON.stringify(o), { status, headers: { ...h, 'Content-Type': 'application/json' } });
