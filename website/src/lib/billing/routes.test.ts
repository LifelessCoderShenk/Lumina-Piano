import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import Stripe from 'stripe';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), getUser: vi.fn(), create: vi.fn(), update: vi.fn() }));
const stripe = new Stripe('sk_test_local_only');
vi.mock('@/lib/billing/server', () => ({
  billingDatabase: () => ({ rpc: mocks.rpc }),
  paymentClient: () => ({ webhooks: stripe.webhooks, checkout: { sessions: { create: mocks.create } } }),
}));
vi.mock('@/lib/auth/server', () => ({ accountClient: async () => ({ auth: { getUser: mocks.getUser } }) }));
vi.mock('@/lib/billing/payments', async importOriginal => ({
  ...await importOriginal<typeof import('./payments')>(), resolveLicenseUpdate: mocks.update,
}));
const secret = 'whsec_local_fixture_only';
beforeEach(() => {
  vi.clearAllMocks();
  for (const [key, value] of Object.entries({ CHECKOUT_ENABLED: 'true', AUTH_SITE_URL: 'https://lumina.example',
    STRIPE_SECRET_KEY: 'sk_test_local_only', STRIPE_WEBHOOK_SECRET: secret, SUPABASE_SERVICE_ROLE_KEY: 'local-fixture', NEXT_PUBLIC_SUPABASE_URL: 'https://local.invalid' })) vi.stubEnv(key, value);
  mocks.getUser.mockResolvedValue({ data: { user: { id: 'verified-user' } } });
  mocks.rpc.mockResolvedValue({ data: [{ attempt_id: 'attempt', created_at: '2026-12-09T12:00:00Z' }], error: null });
  mocks.create.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/session' });
  mocks.update.mockResolvedValue({ userId: 'verified-user', paymentId: 'pi_fixture', status: 'paid' });
});
afterEach(() => vi.unstubAllEnvs());
const checkout = (origin = 'https://lumina.example') => new Request('https://lumina.example/api/checkout', { method: 'POST', headers: { origin }, body: 'amount=1&user_id=attacker' });

it('rejects cross-site checkout and refuses payment creation without sign-in', async () => {
  const { POST } = await import('@/app/api/checkout/route');
  expect((await POST(checkout('https://attacker.example'))).status).toBe(403);
  mocks.getUser.mockResolvedValue({ data: { user: null } });
  expect((await POST(checkout())).headers.get('location')).toBe('https://lumina.example/login');
  expect(mocks.create).not.toHaveBeenCalled();
});
it('ignores browser amount/account fields and uses the server attempt key', async () => {
  const { POST } = await import('@/app/api/checkout/route');
  expect((await POST(checkout())).status).toBe(303);
  const [params, options] = mocks.create.mock.calls[0];
  expect(params.client_reference_id).toBe('verified-user');
  expect(params.line_items[0].price_data.unit_amount).toBe(1000);
  expect(options.idempotencyKey).toBe('lumina-license-attempt');
});
it('blocks disabled checkout and repeat purchases', async () => {
  const { POST } = await import('@/app/api/checkout/route');
  vi.stubEnv('CHECKOUT_ENABLED', 'false');
  expect((await POST(checkout())).headers.get('location')).toContain('unavailable');
  vi.stubEnv('CHECKOUT_ENABLED', 'true');
  mocks.rpc.mockResolvedValue({ data: [], error: null });
  expect((await POST(checkout())).headers.get('location')).toBe('https://lumina.example/account');
  expect(mocks.create).not.toHaveBeenCalled();
});
const webhook = (body: string, signature?: string) => new Request('https://lumina.example/api/payments/webhook', {
  method: 'POST', body, headers: signature ? { 'stripe-signature': signature } : {},
});
const payload = JSON.stringify({ id: 'evt_fixture', type: 'checkout.session.completed', livemode: false, data: { object: {} } });
const signed = () => stripe.webhooks.generateTestHeaderString({ payload, secret });
it('blocks sandbox sales and fulfillment on the released desktop database', async () => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://sijaebntazfvxnrcykyx.supabase.co/');
  const create = await import('@/app/api/checkout/route');
  const receive = await import('@/app/api/payments/webhook/route');
  expect((await create.POST(checkout())).headers.get('location')).toContain('unavailable');
  expect((await receive.POST(webhook(payload, signed()))).status).toBe(400);
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it('rejects missing, forged, stale and altered webhook signatures before any write', async () => {
  const { POST } = await import('@/app/api/payments/webhook/route');
  for (const request of [webhook(payload), webhook(payload, 'bad'), webhook(payload + ' ', signed()),
    webhook(payload, stripe.webhooks.generateTestHeaderString({ payload, secret, timestamp: 1 }))]) {
    expect((await POST(request)).status).toBe(400);
  }
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it('applies signed updates and returns retryable failures when database writes fail', async () => {
  const { POST } = await import('@/app/api/payments/webhook/route');
  expect((await POST(webhook(payload, signed()))).status).toBe(200);
  expect(mocks.rpc).toHaveBeenCalledWith('apply_license_payment', { p_user_id: 'verified-user', p_payment_id: 'pi_fixture', p_status: 'paid' });
  mocks.rpc.mockResolvedValue({ error: new Error('Unavailable') });
  expect((await POST(webhook(payload, signed()))).status).toBe(500);
});
it('rejects sandbox events against a live key', async () => {
  const { POST } = await import('@/app/api/payments/webhook/route');
  vi.stubEnv('STRIPE_SECRET_KEY', 'sk_live_fixture_only');
  expect((await POST(webhook(payload, signed()))).status).toBe(400);
  expect(mocks.rpc).not.toHaveBeenCalled();
});
