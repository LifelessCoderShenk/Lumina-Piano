import type Stripe from "stripe";
import { licensePrice } from "./config";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function licenseOwner(payment: Stripe.PaymentIntent): string | null {
  const user = payment.metadata.lumina_user_id;
  if (payment.metadata.product !== licensePrice.product || !user || !uuid.test(user) ||
      payment.currency !== licensePrice.currency || payment.amount !== licensePrice.amount) return null;
  return user;
}

export function checkoutParameters(userId: string, origin: string, createdAt: string): Stripe.Checkout.SessionCreateParams {
  const metadata = { lumina_user_id: userId, product: licensePrice.product };
  return {
    mode: "payment", allowed_payment_method_types: ["card"], client_reference_id: userId,
    metadata, payment_intent_data: { metadata },
    line_items: [{ quantity: 1, price_data: {
      currency: licensePrice.currency, unit_amount: licensePrice.amount,
      product_data: { name: "Lumina Piano — one-time license", description: "Watermark-free video exports for your Lumina account." },
    } }],
    expires_at: Math.floor(new Date(createdAt).getTime() / 1000) + 3600,
    success_url: `${origin}/account?purchase=processing`,
    cancel_url: `${origin}/account?purchase=canceled`,
  };
}

export type LicenseUpdate = { userId: string; paymentId: string; status: "paid" | "revoked" };

export async function resolveLicenseUpdate(event: Stripe.Event, stripe: Stripe): Promise<LicenseUpdate | null> {
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    if (session.mode !== "payment" || session.payment_status !== "paid" ||
        session.currency !== "usd" || session.amount_total !== 1000 || session.metadata?.product !== licensePrice.product) return null;
    const id = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
    if (!id) return null;
    const payment = await stripe.paymentIntents.retrieve(id, { expand: ["latest_charge"] });
    const userId = licenseOwner(payment);
    if (!userId || session.client_reference_id !== userId || payment.status !== "succeeded" || payment.amount_received !== 1000) return null;
    const charge = payment.latest_charge;
    if (!charge || typeof charge === "string") throw new Error("Payment charge unavailable");
    const revoked = charge.refunded || charge.disputed;
    return { userId, paymentId: payment.id, status: revoked ? "revoked" : "paid" };
  }
  if (event.type === "charge.refunded" || event.type === "charge.dispute.created") {
    const object = event.data.object;
    if (event.type === "charge.refunded" && !event.data.object.refunded) return null;
    const id = typeof object.payment_intent === "string" ? object.payment_intent : object.payment_intent?.id;
    if (!id) return null;
    const payment = await stripe.paymentIntents.retrieve(id);
    const userId = licenseOwner(payment);
    return userId ? { userId, paymentId: payment.id, status: "revoked" } : null;
  }
  return null;
}
