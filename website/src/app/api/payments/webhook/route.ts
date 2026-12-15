import { billingDatabase, paymentClient } from "@/lib/billing/server";
import { resolveLicenseUpdate } from "@/lib/billing/payments";
import { paymentMode } from "@/lib/billing/config";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY) return new Response("Not configured", { status: 503 });
  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });
  const stripe = paymentClient();
  let event;
  try {
    const raw = await request.text();
    if (raw.length > 1_000_000) return new Response("Too large", { status: 413 });
    event = stripe.webhooks.constructEvent(raw, signature, secret);
  } catch { return new Response("Invalid signature", { status: 400 }); }
  const mode = paymentMode();
  if (!mode || event.livemode !== (mode === "live")) return new Response("Wrong payment mode", { status: 400 });
  try {
    const update = await resolveLicenseUpdate(event, stripe);
    if (update) {
      const { error } = await billingDatabase().rpc("apply_license_payment", {
        p_user_id: update.userId, p_payment_id: update.paymentId, p_status: update.status,
      });
      if (error) throw new Error("License update failed");
    }
    return Response.json({ received: true });
  } catch { return new Response("Please retry", { status: 500 }); }
}
