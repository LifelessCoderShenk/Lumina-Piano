import "server-only";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

export function paymentClient() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("Payments are not configured");
  return new Stripe(process.env.STRIPE_SECRET_KEY, { maxNetworkRetries: 2, timeout: 15000 });
}

export function billingDatabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Billing database is not configured");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
