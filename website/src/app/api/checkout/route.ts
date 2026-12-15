import { accountClient } from "@/lib/auth/server";
import { authSiteUrl } from "@/lib/auth/config";
import { checkoutEnabled } from "@/lib/billing/config";
import { billingDatabase, paymentClient } from "@/lib/billing/server";
import { checkoutParameters } from "@/lib/billing/payments";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const origin = authSiteUrl();
  if (request.headers.get("origin") !== origin) return new Response("Forbidden", { status: 403 });
  const back = (path: string) => new Response(null, { status: 303, headers: { Location: `${origin}${path}`, "Cache-Control": "private, no-store" } });
  if (!checkoutEnabled()) return back("/pricing?checkout=unavailable");
  try {
    const client = await accountClient();
    const user = client ? (await client.auth.getUser()).data.user : null;
    if (!user) return back("/login");
    const { data, error } = await billingDatabase().rpc("reserve_license_checkout", { p_user_id: user.id });
    if (error) throw new Error("Could not reserve checkout");
    const attempt = data?.[0];
    if (!attempt) return back("/account");
    const session = await paymentClient().checkout.sessions.create(checkoutParameters(user.id, origin, attempt.created_at), {
      idempotencyKey: `lumina-license-${attempt.attempt_id}`,
    });
    if (!session.url || new URL(session.url).origin !== "https://checkout.stripe.com") return back("/account?purchase=processing");
    return new Response(null, { status: 303, headers: { Location: session.url, "Cache-Control": "private, no-store" } });
  } catch {
    return back("/account?purchase=error");
  }
}
