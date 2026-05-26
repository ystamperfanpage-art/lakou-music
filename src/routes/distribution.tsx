import { createFileRoute } from "@tanstack/react-router";
import { Check, Minus, UserPlus, Crown, Globe2 } from "lucide-react";
import { PartnerBadge } from "@/lib/distribution";
import { useDistroLinkProps } from "@/lib/settings-context";

export const Route = createFileRoute("/distribution")({
  head: () => ({
    meta: [
      { title: "Distribution — Lakou Music" },
      { name: "description", content: "Distribute your music worldwide on Spotify, Apple Music, Tidal and more — exclusive rates for Lakou Music members." },
      { property: "og:title", content: "Lakou Music Distribution" },
      { property: "og:description", content: "Get your music on every major streaming platform through our official partners." },
    ],
  }),
  component: DistributionPage,
});

const PLATFORMS = [
  "Spotify",
  "Apple Music",
  "Tidal",
  "YouTube Music",
  "Boomplay",
  "Deezer",
  "Amazon Music",
];

const STEPS = [
  { icon: UserPlus, title: "Join Lakou Music", body: "Create your free profile in minutes. Get verified and listed in Haiti's pro music network." },
  { icon: Crown, title: "Choose Your Plan", body: "Free, Pro or Industry. Higher tiers unlock deeper discounts, priority onboarding and dedicated support." },
  { icon: Globe2, title: "Distribute Worldwide", body: "Upload your tracks once. We push them to every major streaming platform on earth — and you keep the rights." },
];

const COMPARISON: { feature: string; free: string | boolean; pro: string | boolean; industry: string | boolean }[] = [
  { feature: "Distribute to all major platforms", free: true, pro: true, industry: true },
  { feature: "Keep 100% of your rights", free: true, pro: true, industry: true },
  { feature: "Discount on partner rates", free: "Standard public rates", pro: "15% off", industry: "20% off" },
  { feature: "Onboarding speed", free: "Standard queue", pro: "Priority", industry: "White-glove" },
  { feature: "Support", free: "Email", pro: "Priority support", industry: "Dedicated manager" },
  { feature: "Quarterly royalty report", free: false, pro: false, industry: true },
  { feature: "Featured placements & pitching help", free: false, pro: true, industry: true },
];

const FAQ = [
  {
    q: "Who owns my music after I distribute through Lakou?",
    a: "You do — 100%. We never take ownership of your masters or publishing. Our partners simply handle the delivery to streaming services on your behalf.",
  },
  {
    q: "How are royalties paid out?",
    a: "Royalties are collected by our distribution partner and paid directly to you on a monthly basis once your account meets the partner's minimum payout threshold. Industry members get an additional quarterly performance report from Lakou Music.",
  },
  {
    q: "How long does it take for my music to go live?",
    a: "Most releases go live on all platforms within 2–5 business days. Pro members get priority onboarding and Industry members get white-glove handling — typically 24–48 hours.",
  },
  {
    q: "What does it actually cost?",
    a: "Standard public rates apply for Free members. Pro members get 15% off and Industry members get 20% off — exclusive to Lakou Music. Exact partner rates are shared during onboarding.",
  },
];

function Cell({ value }: { value: string | boolean }) {
  if (value === true) return <Check className="h-5 w-5 text-gold mx-auto" />;
  if (value === false) return <Minus className="h-5 w-5 text-foreground/30 mx-auto" />;
  return <span className="text-sm text-foreground/80">{value}</span>;
}

function DistributionPage() {
  const distroLinkProps = useDistroLinkProps("distribution-page");
  return (
    <div className="bg-[#0a0a0a] text-foreground">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-gold/10 via-transparent to-transparent" />
        <div className="container mx-auto px-4 pt-20 pb-16 relative">
          <div className="max-w-3xl">
            <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">Distribution</div>
            <h1 className="mt-4 font-display text-5xl md:text-7xl font-bold leading-[1.05]">
              Get your music heard everywhere.
            </h1>
            <p className="mt-6 text-lg text-foreground/70 leading-relaxed">
              Lakou Music partners with the world's leading distributors to put Haitian artists on every major streaming platform —
              <span className="text-foreground"> at exclusive member rates not available to the public.</span>
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">How it works</div>
        <h2 className="mt-3 font-display text-4xl md:text-5xl">Three steps to global release.</h2>

        <div className="mt-10 grid md:grid-cols-3 gap-5">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <div key={title} className="relative rounded-2xl border border-white/10 bg-[#111] p-7">
              <div className="flex items-center gap-4">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gold/10 text-gold">
                  <Icon className="h-6 w-6" />
                </span>
                <span className="font-display text-3xl text-gold/40 tabular-nums">0{i + 1}</span>
              </div>
              <h3 className="mt-5 font-display text-2xl">{title}</h3>
              <p className="mt-2 text-sm text-foreground/70 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Platforms */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">Platforms</div>
        <h2 className="mt-3 font-display text-4xl md:text-5xl">Everywhere people listen.</h2>
        <p className="mt-3 text-foreground/70 max-w-2xl">From household names to fast-growing African and Caribbean platforms — your music shows up.</p>

        <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {PLATFORMS.map((name) => (
            <div
              key={name}
              className="group relative aspect-[16/9] rounded-xl border border-white/10 bg-gradient-to-br from-[#161616] to-[#0d0d0d] flex items-center justify-center hover:border-gold/40 transition-colors"
            >
              <span className="font-display text-xl md:text-2xl text-foreground/85 group-hover:text-gold transition-colors">
                {name}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Comparison */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">Member benefits</div>
        <h2 className="mt-3 font-display text-4xl md:text-5xl">What each plan unlocks.</h2>

        <div className="mt-10 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[640px] text-left">
            <thead className="bg-background/5">
              <tr>
                <th className="p-5 text-xs uppercase tracking-wider text-foreground/50 font-semibold">Feature</th>
                <th className="p-5 text-xs uppercase tracking-wider text-foreground/50 font-semibold text-center">Free</th>
                <th className="p-5 text-xs uppercase tracking-wider text-gold font-semibold text-center">Pro</th>
                <th className="p-5 text-xs uppercase tracking-wider text-gold font-semibold text-center">Industry</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map((row, i) => (
                <tr key={row.feature} className={i % 2 === 0 ? "bg-[#0d0d0d]" : "bg-[#111]"}>
                  <td className="p-5 text-sm text-foreground/85">{row.feature}</td>
                  <td className="p-5 text-center"><Cell value={row.free} /></td>
                  <td className="p-5 text-center"><Cell value={row.pro} /></td>
                  <td className="p-5 text-center"><Cell value={row.industry} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">FAQ</div>
        <h2 className="mt-3 font-display text-4xl md:text-5xl">Common questions.</h2>

        <div className="mt-10 grid md:grid-cols-2 gap-5">
          {FAQ.map(({ q, a }) => (
            <div key={q} className="rounded-2xl border border-white/10 bg-[#111] p-6">
              <h3 className="font-display text-xl text-foreground">{q}</h3>
              <p className="mt-3 text-sm text-foreground/70 leading-relaxed">{a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 py-20">
        <div className="relative overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-[#181818] to-[#0a0a0a] p-10 md:p-14 text-center">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-r from-gold/10 via-transparent to-gold/10" />
          <div className="relative">
            <h2 className="font-display text-3xl md:text-5xl">Ready to release?</h2>
            <p className="mt-4 text-foreground/70 max-w-xl mx-auto">
              Join Lakou Music and start distributing your music to every major platform — at exclusive member rates.
            </p>
            <div className="mt-8 inline-flex items-center gap-3">
              <a
                {...distroLinkProps}
                className="inline-flex items-center justify-center rounded-full bg-gold px-8 py-4 text-base font-semibold text-gold-foreground hover:opacity-90"
              >
                Start Distributing Your Music
              </a>
              <PartnerBadge />
            </div>
            <p className="mt-4 text-xs text-foreground/50 max-w-md mx-auto">
              By joining through Lakou Music you get member exclusive rates. Powered by DistroKid.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
