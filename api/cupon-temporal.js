/* TEMPORAL: crea el cupón NAVIDAD15 en Stripe y se borra en el commit siguiente. */
import { createHash } from 'node:crypto';
import { stripe } from './_stripe.js';
import { leerStock } from './_stock.js';

const HASH = 'cc5dc2643de32885d5c090b7f1d13f6c880edc6996476a8d61623b0d1ec2763c';
const VENCE = Math.floor(Date.parse('2026-12-31T23:59:59+01:00') / 1000);

export async function POST(req) {
  const tok = req.headers.get('x-token') || '';
  if (createHash('sha256').update(tok).digest('hex') !== HASH) return new Response('no', { status: 404 });
  try {
    const ya = await stripe('/promotion_codes?code=NAVIDAD15&limit=1');
    if (ya.data.length) return Response.json({ existia: true, id: ya.data[0].id });
    const productos = Object.values(await leerStock()).map((s) => s.producto);
    const cupon = await stripe('/coupons', { metodo: 'POST', datos: {
      name: 'Navidad 15%', percent_off: 15, duration: 'once', redeem_by: VENCE,
      applies_to: { products: productos }, metadata: { tienda: 'tiribon' },
    } });
    let codigo;
    try {
      codigo = await stripe('/promotion_codes', { metodo: 'POST', datos: { code: 'NAVIDAD15', coupon: cupon.id, expires_at: VENCE } });
    } catch {
      codigo = await stripe('/promotion_codes', { metodo: 'POST', datos: { code: 'NAVIDAD15', promotion: { type: 'coupon', coupon: cupon.id }, expires_at: VENCE } });
    }
    return Response.json({ cupon: cupon.id, codigo: codigo.code, activo: codigo.active, productos: productos.length });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
