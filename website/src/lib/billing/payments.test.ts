// @vitest-environment node
import { expect, it, vi } from 'vitest';
import type Stripe from 'stripe';
import { checkoutParameters, resolveLicenseUpdate } from './payments';

const user = '00000000-0000-0000-0000-000000000001';
const metadata = { lumina_user_id: user, product: 'lumina-lifetime-v1' };
const payment = { id: 'pi_example', metadata, currency: 'usd', amount: 1000, amount_received: 1000, status: 'succeeded', latest_charge: { refunded: false, disputed: false } };
const session = { mode: 'payment', payment_status: 'paid', currency: 'usd', amount_total: 1000, metadata, client_reference_id: user, payment_intent: 'pi_example' };
const event = (type: string, object: object) => ({ type, data: { object } }) as Stripe.Event;
const client = (value = payment) => ({ paymentIntents: { retrieve: vi.fn().mockResolvedValue(value) } }) as unknown as Stripe;

it('charges exactly $10 once, binds the verified account and uses fixed return URLs', () => {
  const params = checkoutParameters(user, 'https://lumina.example', '2026-12-09T12:00:00Z');
  expect(params.mode).toBe('payment');
  expect(params.line_items?.[0].price_data?.unit_amount).toBe(1000);
  expect(params.payment_intent_data?.metadata).toEqual(metadata);
  expect(params.success_url).toBe('https://lumina.example/account?purchase=processing');
});
it('fulfills a verified successful payment', async () => {
  expect(await resolveLicenseUpdate(event('checkout.session.completed', session), client())).toEqual({ userId: user, paymentId: 'pi_example', status: 'paid' });
});
it.each([{ payment_status: 'unpaid' }, { amount_total: 1 }, { currency: 'eur' }, { client_reference_id: 'other-user' }, { metadata: {} }])('rejects invalid checkout data %j', async patch => {
  expect(await resolveLicenseUpdate(event('checkout.session.completed', { ...session, ...patch }), client())).toBeNull();
});
it('rejects metadata and amount mismatches on the retrieved payment', async () => {
  expect(await resolveLicenseUpdate(event('checkout.session.completed', session), client({ ...payment, amount: 1 }))).toBeNull();
  expect(await resolveLicenseUpdate(event('checkout.session.completed', session), client({ ...payment, metadata: { ...metadata, lumina_user_id: 'not-a-user' } }))).toBeNull();
});
it('handles a full refund arriving before or after checkout completion', async () => {
  expect(await resolveLicenseUpdate(event('charge.refunded', { refunded: true, payment_intent: 'pi_example' }), client())).toMatchObject({ status: 'revoked' });
  expect(await resolveLicenseUpdate(event('checkout.session.completed', session), client({ ...payment, latest_charge: { refunded: true, disputed: false } }))).toMatchObject({ status: 'revoked' });
});
it('keeps partial refunds active and suspends disputed payments', async () => {
  expect(await resolveLicenseUpdate(event('charge.refunded', { refunded: false, payment_intent: 'pi_example' }), client())).toBeNull();
  expect(await resolveLicenseUpdate(event('charge.dispute.created', { payment_intent: 'pi_example' }), client())).toMatchObject({ status: 'revoked' });
});
