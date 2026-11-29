import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { site } from "@/lib/site";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return <Container className="py-16 sm:py-24">
    <article className="max-w-3xl [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-medium [&_p]:mt-3 [&_p]:leading-relaxed [&_p]:text-secondary [&_a]:underline [&_a]:underline-offset-4">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
      <p>Effective November 28, 2026</p>
      {children}
      <h2>Contact</h2>
      <p>Lumina Piano is an independent project operated from California, United States, with an initial U.S. launch. Contact <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>.</p>
    </article>
  </Container>;
}
