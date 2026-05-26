import { createFileRoute } from "@tanstack/react-router";
import { GAPS } from "@/lib/mock-data";
import { ArrowUpRight } from "lucide-react";

export const Route = createFileRoute("/gaps")({
  head: () => ({
    meta: [
      { title: "Opportunities in the Industry — Lakou Music" },
      { name: "description", content: "Missing services in Haitian music — music lawyers, analytics, schools, grants, booking agents and PR. Open opportunities for builders." },
      { property: "og:title", content: "Industry Opportunities — Lakou Music" },
      { property: "og:description", content: "What Haiti's music industry is missing." },
    ],
  }),
  component: GapsPage,
});

function GapsPage() {
  return (
    <section className="container mx-auto px-4 py-16">
      <div className="max-w-3xl">
        <div className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Industry Gaps</div>
        <h1 className="mt-4 font-display text-5xl md:text-6xl font-bold">Opportunities in the industry.</h1>
        <p className="mt-4 text-muted-foreground text-lg leading-relaxed">
          The services Haitian music is missing — open opportunities for entrepreneurs, lawyers, educators and organizers to step in and build.
        </p>
      </div>

      <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {GAPS.map((g) => (
          <article key={g.title} className="rounded-2xl border border-border bg-card p-7 card-hover-gold">
            <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold">
              <ArrowUpRight className="h-3 w-3" /> Open Opportunity
            </span>
            <h3 className="mt-5 font-display text-2xl font-bold">{g.title}</h3>
            <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{g.desc}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
