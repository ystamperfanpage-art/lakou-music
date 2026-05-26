import { createFileRoute, Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import { toast } from "sonner";
import haitiCulture from "@/assets/haiti-culture.jpg";

export const Route = createFileRoute("/industry-gaps")({
  head: () => ({
    meta: [
      { title: "Industry Gaps — Lakou Music" },
      { name: "description", content: "Where the Haitian music industry needs builders — music lawyers, analytics, schools, grants, booking agents and PR." },
      { property: "og:title", content: "Industry Gaps — Lakou Music" },
      { property: "og:description", content: "The infrastructure gaps — and opportunities — in Haitian music." },
    ],
  }),
  component: IndustryGapsPage,
});

const GAPS = [
  { icon: "⚖️", title: "Music Lawyers", desc: "No legal professionals specializing in Haitian music contracts, publishing rights, or intellectual property. Artists sign deals without understanding what they are signing." },
  { icon: "📊", title: "Music Data and Analytics", desc: "No platform tracking streaming trends, audience demographics, or market data specific to Haitian music genres. Labels make decisions blind." },
  { icon: "🎓", title: "Music Schools and Mentorship", desc: "Formal music business education and structured mentorship programs are nearly nonexistent in Haiti and underrepresented in the diaspora." },
  { icon: "💰", title: "Grants and Funding", desc: "No centralized resource connecting Haitian artists to funding opportunities, grants, or investors interested in the Haitian music market." },
  { icon: "🎙️", title: "Dedicated Booking Agents", desc: "Very few professional booking agents specialize in Haitian artists seeking international gigs, tours, or festival placements outside of Haiti." },
  { icon: "🌍", title: "International PR Firms", desc: "Almost no PR firms specialize in breaking Haitian artists into global press, international playlists, or mainstream media outside of the community." },
];

function IndustryGapsPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", service: "", description: "", email: "" });
  const { t } = useI18n();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.service) {
      toast.error("Please fill in name, service type and email");
      return;
    }
    toast.success("Thanks — we'll be in touch.");
    setForm({ name: "", service: "", description: "", email: "" });
    setOpen(false);
  };

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden -mt-px">
        <div
          className="relative bg-cover bg-center min-h-[420px] md:min-h-[520px] flex items-center"
          style={{ backgroundImage: `url(${haitiCulture})` }}
        >
          <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.78)" }} />
          <div className="relative container mx-auto px-4 py-24 text-center">
            <div className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">INDUSTRY ANALYSIS</div>
            <h1
              className="mt-5 font-display text-4xl md:text-6xl font-bold text-foreground max-w-4xl mx-auto leading-tight"
              style={{ textShadow: "0 2px 20px rgba(0,0,0,0.8)" }}
            >
              {t("gaps.title")}
            </h1>
            <p
              className="mt-6 text-lg md:text-xl text-foreground/85 max-w-2xl mx-auto leading-relaxed"
              style={{ textShadow: "0 2px 20px rgba(0,0,0,0.8)" }}
            >
              The talent has always been there. The infrastructure has not. These are the gaps — and the opportunities — waiting to be filled.
            </p>
          </div>
        </div>
      </section>

      {/* Gaps grid */}
      <section className="container mx-auto px-4 py-20">
        <div className="grid md:grid-cols-2 gap-6">
          {GAPS.map((g) => (
            <article
              key={g.title}
              className="group relative rounded-2xl p-7 transition-all duration-300 hover:-translate-y-1"
              style={{
                backgroundColor: "#111118",
                borderLeft: "3px solid #C8972A",
                boxShadow: "0 0 0 1px rgba(200,151,42,0.15)",
              }}
            >
              <div className="flex items-start gap-4">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl"
                  style={{ backgroundColor: "rgba(200,151,42,0.15)", border: "1px solid rgba(200,151,42,0.4)" }}
                >
                  {g.icon}
                </div>
                <div className="flex-1">
                  <span className="inline-flex items-center rounded-full border border-gold/40 bg-gold/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold">
                    Open Opportunity
                  </span>
                  <h3 className="mt-3 font-display text-2xl font-bold text-foreground">{g.title}</h3>
                  <p className="mt-3 text-sm text-muted-foreground leading-relaxed font-sans">{g.desc}</p>
                </div>
              </div>
              <div
                className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ boxShadow: "0 0 24px rgba(200,151,42,0.35), inset 0 0 0 1px rgba(200,151,42,0.5)" }}
              />
            </article>
          ))}
        </div>

        {/* Bottom CTA */}
        <div
          className="mt-16 rounded-2xl p-10 md:p-14 text-center"
          style={{ backgroundColor: "#0d0d12", border: "1px solid rgba(200,151,42,0.35)" }}
        >
          <div className="text-5xl">💡</div>
          <h2 className="mt-4 font-display text-3xl md:text-4xl font-bold text-foreground">See a gap? Fill it.</h2>
          <p className="mt-4 max-w-2xl mx-auto text-muted-foreground leading-relaxed">
            Every gap above is a real business waiting to be built. The Haitian music industry is growing fast and needs infrastructure to match the talent. If you are building something in this space Lakou Music wants to feature you.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => setOpen(true)}
              className="inline-flex items-center rounded-full bg-gold px-6 py-3 text-sm font-semibold text-gold-foreground hover:opacity-90 transition-opacity"
            >
              Submit Your Service
            </button>
            <Link
              to="/list-yourself"
              className="inline-flex items-center rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-foreground hover:bg-background/5 transition-colors"
            >
              Join the Network
            </Link>
          </div>
        </div>
      </section>

      {/* Submit modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/70" onClick={() => setOpen(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={submit}
            className="w-full max-w-md rounded-2xl p-7 space-y-4"
            style={{ backgroundColor: "#111118", border: "1px solid rgba(200,151,42,0.35)" }}
          >
            <h3 className="font-display text-2xl font-bold text-foreground">Submit Your Service</h3>
            <input
              className="w-full rounded-md bg-background border border-border px-3 py-2 text-sm"
              placeholder="Your name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              className="w-full rounded-md bg-background border border-border px-3 py-2 text-sm"
              placeholder="Service type (e.g. Music Lawyer)"
              value={form.service}
              onChange={(e) => setForm({ ...form, service: e.target.value })}
            />
            <textarea
              className="w-full rounded-md bg-background border border-border px-3 py-2 text-sm min-h-[100px]"
              placeholder="Describe what you offer"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <input
              type="email"
              className="w-full rounded-md bg-background border border-border px-3 py-2 text-sm"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground">
                Cancel
              </button>
              <button type="submit" className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-gold-foreground hover:opacity-90">
                Submit
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
