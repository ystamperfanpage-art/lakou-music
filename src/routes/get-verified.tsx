import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/get-verified")({
  component: GetVerifiedPage,
  head: () => ({
    meta: [
      { title: "Get Verified — Lakou Music" },
      { name: "description", content: "Verify your professional profile on Lakou Music and earn the gold checkmark." },
    ],
  }),
});

function GetVerifiedPage() {
  return (
    <section className="container mx-auto px-4 py-20 max-w-3xl">
      <div className="text-xs uppercase tracking-[0.25em] text-gold mb-4">Verification</div>
      <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight flex items-center gap-3">
        Get Verified <ShieldCheck className="h-9 w-9 text-gold" />
      </h1>
      <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
        The gold checkmark signals you are a real, vetted professional in the Haitian music industry.
        Verified profiles rank higher in the Network and unlock direct contact from Pro members.
      </p>

      <ol className="mt-10 space-y-5">
        {[
          { t: "Complete your profile", d: "Bio, role, location, links, and a clear photo." },
          { t: "Submit proof of work", d: "Credits, releases, press, or links to your portfolio." },
          { t: "Identity check", d: "Quick confirmation we are talking to the real you." },
          { t: "Receive your gold check", d: "Usually within 5 business days." },
        ].map((s, i) => (
          <li key={i} className="flex gap-4 rounded-xl border border-border/60 p-5">
            <div className="h-9 w-9 shrink-0 rounded-full bg-gold text-gold-foreground flex items-center justify-center font-semibold">
              {i + 1}
            </div>
            <div>
              <div className="font-semibold">{s.t}</div>
              <div className="text-sm text-muted-foreground mt-1">{s.d}</div>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-12 flex flex-wrap gap-3">
        <Link
          to="/list-yourself"
          className="inline-flex items-center rounded-full bg-gold px-6 py-3 text-sm font-semibold text-gold-foreground hover:opacity-90"
        >
          Start verification
        </Link>
        <Link
          to="/pricing"
          className="inline-flex items-center rounded-full border border-border px-6 py-3 text-sm font-semibold hover:bg-accent"
        >
          View plans
        </Link>
      </div>
    </section>
  );
}
