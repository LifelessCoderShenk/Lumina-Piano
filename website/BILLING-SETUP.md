# $10 one-time licenses

Implemented, but sales are disabled until `CHECKOUT_ENABLED=true`. Do not enable it just to make a button appear.

## Configuration

1. Use an activated Stripe account. Start with a Stripe sandbox and a separate Supabase test project; test-mode payments must never grant licenses in the customer database.
2. Apply `supabase/migrations/202612090001_checkout.sql` after the existing accounts migration. It adds private payment records and service-role-only transactional functions. Do not grant clients write access to entitlements.
3. In the server environment, set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, and the existing public Supabase URL. Set `AUTH_SITE_URL` to the canonical HTTPS website origin. Never expose secret keys through `NEXT_PUBLIC_*`, the desktop app, source control, or chat.
4. Register `https://YOUR-HOST/api/payments/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`, and `charge.dispute.created`. Use this endpoint's signing secret, not a CLI listener's secret. Webhook processing remains enabled when new checkout creation is disabled so existing payments can finish.
5. Checkout creates the $10 USD one-time item on the server. It accepts card payments, does not accept a browser-supplied price, and binds payment metadata to the verified Supabase account. No subscription, discounts, tax calculation, invoice add-on, or automatic tax service is enabled by this implementation. Confirm the launch tax treatment before activating live sales.
6. Finish purchase terms, refund policy, and payment-provider privacy disclosures before opening sales. The existing public terms still describe the unpaid preview. Confirm applicable hosting plan requirements for commercial use. Publish the Windows build containing license verification before enabling checkout; older builds always watermark exports. The older macOS preview is not yet license-aware.
7. Run the acceptance checks below in the sandbox, then configure live keys/webhook against the live database and set `CHECKOUT_ENABLED=true`. Keep preview deployments on separate sandbox resources. Do not enable live sales through an automatic deployment alone.

## Verification

`npm run test:billing` runs real PostgreSQL migration/RLS checks in isolated PGlite plus Stripe signature, checkout, and payment validation tests. `npm run lint`, `npm run typecheck`, and `npm run build` validate the website. Desktop tests cover protected entitlement reads and paid/trial watermark decisions.

Before live payments, verify with Stripe sandbox cards:

- Signed-out purchase goes to login; signed-in checkout charges exactly $10 USD once.
- Successful payment upgrades only the purchasing account; cancel and declined payment preserve trial.
- The account page may show “confirming” until the webhook arrives. Refresh status rather than paying again.
- Repeat clicks use one stored attempt/idempotency key for an hour. Once a license is active, checkout is blocked.
- Invalid signatures and wrong-mode events cannot update a license; database failures return 500 for retry.
- Duplicate and out-of-order events are safe. Full refunds and disputes revoke the affected payment; late completion cannot reactivate it. Partial refunds retain access. A new paid purchase can restore access. Dispute reversals require a reviewed manual reconciliation; they are not automatically reinstated.
- In the current Windows build, sign in with the same account, select Refresh license, and export both MIDI and camera/performance video. Paid exports omit the watermark; trials retain it.
- License verification requires a connection for each signed-in export. If it fails, export stops with an explanation rather than silently applying a watermark. Signed-out exports remain available with the watermark. No offline paid-license cache is implemented.
- Account deletion removes checkout attempts and clears the user link on payment records; payment IDs/status remain for replay protection. Deleted users are never recreated by webhooks. Establish the provider's financial-record retention process before sales.

## Operational recovery

Keep the webhook signing secret available across redeployments. Review failed deliveries in Stripe and resend after fixing the cause. The database transaction is idempotent by payment ID, and refunds are terminal for that payment. Do not mark a license paid from a success URL, email address, user metadata, or a browser field.

Sources: https://docs.stripe.com/checkout/fulfillment and https://docs.stripe.com/events/manage-webhook-endpoints
