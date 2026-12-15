export const licensePrice = { amount: 1000, currency: "usd", label: "$10 USD", product: "lumina-lifetime-v1" } as const;

// The released desktop builds read this project. Never write sandbox purchases there.
export function paymentMode() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (key?.startsWith("sk_live_")) return "live";
  if (!key?.startsWith("sk_test_") || !process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const database = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (database.hostname === "sijaebntazfvxnrcykyx.supabase.co") return null;
  return "test";
}

export function checkoutEnabled() {
  return process.env.CHECKOUT_ENABLED === "true" && paymentMode() !== null && Boolean(
    process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET &&
    process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.AUTH_SITE_URL,
  );
}
