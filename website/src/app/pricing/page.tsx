import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { ButtonLink } from "@/components/ui/button";
import { checkoutEnabled, licensePrice } from "@/lib/billing/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Try Lumina Piano with no time limit. Get watermark-free exports with a $10 USD one-time license.",
};

export default function Pricing() {
  return (
    <PageIntro
      eyebrow="Pricing"
      title={
        <>
          Try it first.
          <br />
          Make it yours.
        </>
      }
      description="Free trial. No time limit. Watermarked exports."
    >
      <div className="mt-14 max-w-2xl rounded-2xl border border-line bg-card p-8 sm:p-10">
        <h2 className="text-xl font-medium">
          One-time license
        </h2>
        <p className="mb-7 mt-4 leading-relaxed text-secondary">
          <span className="text-4xl font-semibold text-primary">{licensePrice.label}</span>
          <span className="mt-3 block">Pay once. Export without the watermark.</span>
        </p>
        {checkoutEnabled() ? <ButtonLink href="/account">Get Lumina Piano — $10</ButtonLink> : <p className="mb-6 text-secondary">Purchases open soon.</p>}
        <p className="mt-5"><ButtonLink href="/download" variant="secondary">Try it free</ButtonLink></p>
      </div>
    </PageIntro>
  );
}
