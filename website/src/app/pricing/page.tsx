import { PageIntro } from "@/components/page-intro";
import { ButtonLink } from "@/components/ui/button";

export const metadata = { title: "Free account" };

export default function FreeAccount() {
  return (
    <PageIntro eyebrow="Free account" title="Lumina Piano is free." description="No time limit. Sign in to the desktop app to export without a watermark.">
      <div className="mt-8 flex flex-wrap gap-4">
        <ButtonLink href="/download">Download Lumina Piano</ButtonLink>
        <ButtonLink href="/account" variant="secondary">Your account</ButtonLink>
      </div>
    </PageIntro>
  );
}
