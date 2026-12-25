import { createClient } from 'jsr:@supabase/supabase-js@2';
export const db = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const base = () => Deno.env.get('QPAY_BASE_URL') || 'https://merchant.qpay.mn';
export const configured = () => ['QPAY_USERNAME', 'QPAY_PASSWORD', 'QPAY_INVOICE_CODE'].every((k) => !!Deno.env.get(k));

async function token() {
  const r = await fetch(base() + '/v2/auth/token', { method: 'POST', headers: { Authorization: 'Basic ' + btoa(Deno.env.get('QPAY_USERNAME') + ':' + Deno.env.get('QPAY_PASSWORD')) } });
  if (!r.ok) throw new Error('qpay_auth_' + r.status);
  return (await r.json()).access_token as string;
}
export async function qpay(path: string, body: unknown) {
  const r = await fetch(base() + path, { method: 'POST', headers: { Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('qpay_' + r.status);
  return await r.json();
}
/* Төлбөрийг зөвхөн QPay-ээс өөрөөс нь асууж баталгаажуулна */
export async function verify(p: { id: string; invoice_id: string | null; amount: number; status: string }) {
  if (p.status === 'paid') return true;
  if (!p.invoice_id) return false;
  const res = await qpay('/v2/payment/check', { object_type: 'INVOICE', object_id: p.invoice_id, offset: { page_number: 1, page_limit: 100 } });
  const paid = (res.rows || []).filter((x: any) => x.payment_status === 'PAID').reduce((s: number, x: any) => s + Number(x.payment_amount), 0);
  if (paid < p.amount) return false;
  const { error } = await db().rpc('mark_paid', { pid: p.id });
  if (error) throw error;
  return true;
}
