/* QPay төлбөрийн дараа дуудна. Нэвтрэлтгүй, гэхдээ өөрөө юунд ч итгэхгүй: QPay-ээс дахин шалгана. */
import { db, configured, verify } from '../_shared/qpay.ts';
Deno.serve(async (req) => {
  const pid = new URL(req.url).searchParams.get('pid') || '';
  if (!/^[0-9a-f-]{36}$/.test(pid) || !configured()) return new Response('SUCCESS');
  try {
    const { data: p } = await db().from('payments').select('*').eq('id', pid).maybeSingle();
    if (p) await verify(p);
  } catch (e) { console.error(e); return new Response('ERROR', { status: 500 }); }
  return new Response('SUCCESS');
});
