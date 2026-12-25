import { db, configured, qpay, verify } from '../_shared/qpay.ts';
const CORS = { 'Access-Control-Allow-Origin': 'https://uchralpurevdorj.com', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const sb = db();
    const { data: { user } } = await sb.auth.getUser((req.headers.get('Authorization') || '').replace('Bearer ', ''));
    if (!user) return json({ error: 'login' }, 401);
    const body = await req.json();
    if (!configured()) return json({ error: 'not_configured' });

    if (body.action === 'check') {
      const { data: p } = await sb.from('payments').select('*').eq('id', body.payment_id).eq('user_id', user.id).maybeSingle();
      if (!p) return json({ error: 'not_found' }, 404);
      return json({ paid: await verify(p) });
    }
    if (body.action === 'create') {
      const { data: plan } = await sb.from('plans').select('*').eq('id', body.plan).eq('active', true).maybeSingle();
      const { data: l } = await sb.from('listings').select('id,title,status').eq('id', body.listing_id).eq('user_id', user.id).maybeSingle();
      if (!plan || !l) return json({ error: 'not_found' }, 404);
      if (l.status !== 'approved') return json({ error: 'not_approved' }, 400);
      const since = new Date(Date.now() - 3600e3).toISOString();
      const { count } = await sb.from('payments').select('id', { count: 'exact', head: true }).eq('user_id', user.id).gte('created_at', since);
      if ((count || 0) >= 10) return json({ error: 'too_many' }, 429);
      const { data: p, error } = await sb.from('payments').insert({ user_id: user.id, listing_id: l.id, plan_id: plan.id, amount: plan.amount, days: plan.days }).select().single();
      if (error) throw error;
      const inv = await qpay('/v2/invoice', {
        invoice_code: Deno.env.get('QPAY_INVOICE_CODE'), sender_invoice_no: p.id.replaceAll('-', '').slice(0, 32), invoice_receiver_code: 'terminal',
        invoice_description: `Toonot ${plan.name}`, amount: plan.amount,
        callback_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/qpay-callback?pid=${p.id}`,
      });
      await sb.from('payments').update({ invoice_id: inv.invoice_id }).eq('id', p.id);
      return json({ payment_id: p.id, amount: plan.amount, qr_image: inv.qr_image, urls: (inv.urls || []).map((u: any) => ({ name: u.name, link: u.link })) });
    }
    return json({ error: 'bad_action' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: 'server' }, 500);
  }
});
