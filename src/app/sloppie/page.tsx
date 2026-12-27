import type { Metadata } from "next";
import { SloppieIndex } from "@/components/sloppie-index";
import { getAllSloppieEntries } from "@/lib/content";

export const metadata: Metadata = {
  title: "Sloppie",
  description:
    "Raw AI prompts, unedited model outputs, and brief human margin notes on what survived.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function SloppiePage() {
  const entries = getAllSloppieEntries();

  return (
    <div className="space-y-8">
      <header className="space-y-3 border-b border-border pb-6">
        <p className="font-mono text-[11px] tracking-wider text-muted uppercase">
          Provenance log · Unedited AI outputs · Noindex
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-fg">
          Sloppie
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          Raw prompts, unedited AI-generated research outputs, and brief human
          verdicts on what held up and what broke. Kept separate from main
          writing so provenance stays explicit.
        </p>
      </header>

      <SloppieIndex entries={entries} />
    </div>
  );
}
