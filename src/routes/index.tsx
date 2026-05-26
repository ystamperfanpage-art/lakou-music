import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, UserPlus, Sparkles, Compass, Quote, Mail, Megaphone, Check } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PROFILES } from "@/lib/mock-data";
import { subscribeAndWelcome } from "@/lib/newsletter.functions";
import { TypeBadge } from "@/components/TypeBadge";
import { BreakingArtistsRow } from "@/components/BreakingArtistsRow";
import { TrendingArtistsSection } from "@/components/TrendingArtistsSection";
import { VibeRecommenderSection } from "@/components/VibeRecommenderSection";
import { WeeklyPollSection } from "@/components/WeeklyPollSection";
import { WeeklyDropBanner } from "@/components/WeeklyDropBanner";
import {
  HERO_STUDIO, STEP_LAPTOP, STEP_PRODUCER, STEP_STAGE, STRIP_IMAGES,
  AVATAR_MAN_1, AVATAR_WOMAN_1, AVATAR_MAN_2,
} from "@/lib/images";
import haitiCulture from "@/assets/haiti-culture.jpg";
import { useI18n } from "@/lib/i18n";

const emailSchema = z.string().trim().email().max(255);

function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      toast.error("Please enter a valid email address");
      return;
    }
    setLoading(true);
    const { error } = await supabase
      .from("newsletter_subscribers")
      .insert({ email: parsed.data.toLowerCase() });
    setLoading(false);
    if (error) {
      if (error.code === "23505") {
        toast.success("You're already on the list", { description: "See you in your inbox this week." });
        setEmail("");
        return;
      }
      toast.error("Couldn't subscribe", { description: "Please try again in a moment." });
      return;
    }
    subscribeAndWelcome({ data: { email: parsed.data.toLowerCase() } }).catch((err) =>
      console.error("[newsletter] welcome email failed", err),
    );
    toast.success("You're in!", { description: "Check your inbox — your welcome email is on the way." });
    setEmail("");
  }

  return (
    <section className="container mx-auto px-4 py-20 md:py-32">
      <div className="relative overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-tropical/40 via-card to-card p-10 md:p-16">
        <div aria-hidden className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/5 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
            <Mail className="h-3 w-3" /> Weekly Newsletter
          </span>
          <h2 className="mt-6 font-display text-4xl md:text-6xl font-bold leading-tight">
            This Week in <span className="italic text-gold">Haitian Music.</span>
          </h2>
          <p className="mt-5 text-lg text-muted-foreground leading-relaxed">
            Industry news, new opportunities, featured artists and events — delivered to your inbox every week. Free.
          </p>
          <form onSubmit={onSubmit} className="mt-8 flex flex-col sm:flex-row gap-3 max-w-xl">
            <input
              type="email"
              required
              maxLength={255}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="flex-1 rounded-full border border-border bg-background/60 px-5 py-3.5 text-base placeholder:text-muted-foreground focus:outline-none focus:border-gold transition-colors"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center rounded-full bg-gold px-7 py-3.5 font-semibold text-gold-foreground hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {loading ? "Subscribing…" : "Subscribe"}
            </button>
          </form>
          <p className="mt-4 text-xs text-muted-foreground">
            Join 500+ music professionals already subscribed. No spam ever.
          </p>
        </div>
      </div>
    </section>
  );
}

const STATS = [
  { label: "Members", value: 120 },
  { label: "Cities", value: 14 },
  { label: "Opportunities Posted", value: 47 },
  { label: "Beats in Marketplace", value: 83 },
] as const;

function useCountUp(target: number, start: boolean, duration = 2000) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!start) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, start, duration]);
  return n;
}

function StatsBar() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [start, setStart] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStart(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="grid grid-cols-2 md:grid-cols-4 gap-px rounded-2xl border border-gold/30 bg-border/60 overflow-hidden shadow-[0_0_40px_-20px_rgba(212,175,55,0.4)]"
    >
      {STATS.map((s) => (
        <Stat key={s.label} label={s.label} target={s.value} start={start} />
      ))}
    </div>
  );
}

function Stat({ label, target, start }: { label: string; target: number; start: boolean }) {
  const n = useCountUp(target, start);
  return (
    <div className="bg-card p-8 md:p-10 text-center">
      <div className="font-display text-5xl md:text-6xl font-bold text-gold tabular-nums">{n}</div>
      <div className="mt-3 text-xs uppercase tracking-[0.2em] text-muted-foreground">{label}</div>
    </div>
  );
}


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lakou Music — Where Haitian Music Gets Built" },
      { name: "description", content: "Lakou Music is Haiti's professional music network — connecting artists, producers, studios, labels and every professional powering the industry at home and in the diaspora." },
      { property: "og:title", content: "Lakou Music — Haiti's Professional Music Network" },
      { property: "og:description", content: "Where the Haitian music industry connects, grows, and gets paid." },
    ],
  }),
  component: Home,
});

const TICKER = ["Artists", "Producers", "Studios", "DJs", "Labels", "Promoters", "Videographers", "Managers", "Distributors", "Engineers", "Songwriters", "Photographers"];

function Home() {
  const featured = PROFILES.filter((p) => p.featured).slice(0, 4);
  const { t } = useI18n();

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-border/40">
        <div aria-hidden className="absolute inset-0 -z-10">
          <img
            src={HERO_STUDIO}
            alt="Dark cinematic recording studio with mixing console"
            className="absolute inset-0 h-full w-full object-cover"
            loading="eager"
          />
          <div className="absolute inset-0 bg-background/60" />
          <div className="absolute -top-40 -left-40 h-[40rem] w-[40rem] rounded-full bg-tropical/30 blur-3xl animate-hero-1 mix-blend-screen" />
          <div className="absolute -bottom-40 -right-32 h-[36rem] w-[36rem] rounded-full bg-gold/20 blur-3xl animate-hero-2 mix-blend-screen" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/30 to-background" />
        </div>

        <div className="container mx-auto px-4 pt-24 pb-24 md:pt-56 md:pb-52 max-w-6xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/5 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
            <Sparkles className="h-3 w-3" /> {t("home.hero.eyebrow")}
          </span>
          <h1 className="mt-10 font-display text-[2.75rem] sm:text-6xl md:text-8xl lg:text-9xl font-bold leading-[1.05] md:leading-[1.0] tracking-tight">
            {t("home.hero.title")}
          </h1>
          <p className="mt-10 max-w-2xl text-lg md:text-2xl text-muted-foreground leading-relaxed">
            {t("home.hero.lead")}
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/directory" className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 font-semibold text-gold-foreground hover:opacity-90 transition-opacity">
              {t("home.hero.cta1")} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/list-yourself" className="inline-flex items-center gap-2 rounded-full border border-foreground/30 px-7 py-3.5 font-semibold text-foreground hover:bg-foreground/5 transition-colors">
              {t("home.hero.cta2")}
            </Link>
          </div>
        </div>

        {/* Ticker */}
        <div className="relative border-y border-border/50 bg-card/30 overflow-hidden">
          <div className="flex animate-ticker whitespace-nowrap py-4">
            {[...TICKER, ...TICKER].map((t, i) => (
              <span key={i} className="mx-8 text-sm font-medium uppercase tracking-[0.18em] text-foreground/60">
                {t} <span className="ml-8 text-gold">•</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* SOCIAL PROOF STRIP — auto-scrolling mood reel */}
      <section className="relative overflow-hidden py-10 md:py-14 bg-background">
        <div className="flex w-max animate-ticker gap-5">
          {[...STRIP_IMAGES, ...STRIP_IMAGES].map((img, i) => (
            <div
              key={i}
              className={`relative h-44 md:h-56 ${img.width} shrink-0 overflow-hidden rounded-xl bg-card ring-1 ring-border/50`}
            >
              <img
                src={img.src}
                alt={img.alt}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-background/20" />
            </div>
          ))}
        </div>
        {/* edge vignettes */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-24 md:w-40 bg-gradient-to-r from-background to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-24 md:w-40 bg-gradient-to-l from-background to-transparent" />
      </section>

      {/* WEEKLY DROP BANNER */}
      <WeeklyDropBanner />

      {/* BREAKING — UNDERGROUND ARTISTS */}
      <BreakingArtistsRow />

      {/* AI TRENDING ARTISTS */}
      <TrendingArtistsSection />

      {/* AI VIBE RECOMMENDATIONS */}
      <VibeRecommenderSection />

      {/* AI WEEKLY POLL */}
      <WeeklyPollSection />

      {/* ANIMATED STATS BAR */}
      <section className="container mx-auto px-4 py-16 md:py-24">
        <StatsBar />
      </section>

      <div className="container mx-auto px-4"><div className="divider-gold" /></div>

      {/* CULTURAL SECTION */}
      <section className="relative w-full overflow-hidden min-h-[500px] md:min-h-[600px] flex items-center justify-center">
        <img
          src={haitiCulture}
          alt="Haitian street scene with mural, flag and drummer"
          className="absolute inset-0 h-full w-full object-cover object-[80%_center] md:object-center"
          loading="lazy"
        />
        <div className="absolute inset-0" style={{ backgroundColor: "rgba(0,0,0,0.72)" }} />
        <div className="absolute inset-0" style={{ backgroundColor: "rgba(80,20,0,0.15)" }} />
        <div className="relative z-10 px-6 py-24 md:py-32 text-center max-w-3xl mx-auto">
          <span className="inline-block text-[11px] md:text-xs font-semibold uppercase tracking-[0.3em] text-gold">
            KILTI SE RASIN NOU
          </span>
          <h2
            className="mt-6 font-display font-bold text-foreground text-4xl md:text-6xl leading-tight"
            style={{ textShadow: "0 2px 20px rgba(0,0,0,0.8)" }}
          >
            {t("home.culture.title")}
          </h2>
          <p
            className="mt-6 text-foreground/90 text-base md:text-lg leading-relaxed"
            style={{ fontFamily: "'DM Sans', sans-serif", textShadow: "0 2px 20px rgba(0,0,0,0.8)" }}
          >
            {t("home.culture.lead")}
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-x-10 gap-y-3 text-gold text-sm md:text-base font-semibold">
            <span>🇭🇹 {t("home.culture.born")}</span>
            <span>🌍 {t("home.culture.diaspora")}</span>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="container mx-auto px-4 py-20 md:py-32">

        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">How it works</div>
          <h2 className="mt-4 font-display text-4xl md:text-5xl font-bold">Three steps to plug in.</h2>
        </div>
        <div className="mt-14 grid md:grid-cols-3 gap-6">
          {[
            { n: "01", title: "Join Free", desc: "Create your account and claim your place in Haiti's professional music network.", img: STEP_LAPTOP, alt: "Person on a laptop discovering music professionals" },
            { n: "02", title: "Build Your Profile", desc: "Showcase your work, skills, location and availability — and what you charge.", img: STEP_PRODUCER, alt: "Music producer working in a dark studio" },
            { n: "03", title: "Get Discovered", desc: "Labels, managers and clients find you and reach out for paid opportunities.", img: STEP_STAGE, alt: "Artist performing on a dark stage with bright lights" },
          ].map((s) => (
            <div key={s.n} className="rounded-2xl border border-border bg-card p-8 card-hover-gold">
              <div className="relative aspect-square w-24 overflow-hidden rounded-xl">
                <img src={s.img} alt={s.alt} loading="lazy" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-background/40" />
                <div className="absolute inset-0 flex items-end p-2 font-display text-2xl font-bold text-gold">{s.n}</div>
              </div>
              <h3 className="mt-6 font-display text-2xl">{s.title}</h3>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="container mx-auto px-4"><div className="divider-gold" /></div>

      {/* FEATURED MEMBERS */}
      <section className="container mx-auto px-4 py-20 md:py-32">
        <div className="flex items-end justify-between flex-wrap gap-4 mb-12">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Featured Members</div>
            <h2 className="mt-4 font-display text-4xl md:text-5xl font-bold">Inside the network.</h2>
          </div>
          <Link to="/directory" className="text-sm font-semibold text-gold inline-flex items-center gap-1 hover:underline">
            View the full network <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featured.map((p) => (
            <Link
              key={p.id}
              to="/directory"
              className="rounded-2xl border border-border bg-card p-6 card-hover-gold relative"
            >
              <span className="absolute top-4 right-4 text-gold text-sm">⭐</span>
              <div className="font-display text-xl font-bold pr-6">{p.name}</div>
              <div className="mt-1 text-xs text-muted-foreground">{p.location}</div>
              <div className="mt-4"><TypeBadge type={p.type} /></div>
              <p className="mt-4 text-sm text-muted-foreground line-clamp-2 leading-relaxed">{p.bio}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="border-y border-border/40 bg-card/30">
        <div className="container mx-auto px-4 py-24 md:py-32">
          <div className="max-w-2xl mx-auto text-center">
            <Quote className="mx-auto h-10 w-10 text-gold/70" />
            <h2 className="mt-6 font-display text-4xl md:text-5xl font-bold">Trusted by the industry.</h2>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              { quote: "Finally, a serious home for the Haitian music business. What our industry has been missing for thirty years.", name: "Manno Pierre", role: "Grammy-Nominated Producer", img: AVATAR_MAN_1 },
              { quote: "I booked three sessions in my first week. Lakou put my work in front of the right people.", name: "Naïka Joseph", role: "Recording Artist · Brooklyn", img: AVATAR_WOMAN_1 },
              { quote: "Lakou is the network I wish existed when I started. It's where careers get built now.", name: "Ricardo Blanc", role: "Artist Manager · Miami", img: AVATAR_MAN_2 },
            ].map((t) => (
              <figure key={t.name} className="rounded-2xl border border-border bg-background/60 p-7 flex flex-col">
                <blockquote className="font-display text-lg italic text-foreground leading-snug flex-1">
                  "{t.quote}"
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <img
                    src={t.img}
                    alt={`Portrait of ${t.name}`}
                    loading="lazy"
                    className="h-12 w-12 rounded-full object-cover ring-2 ring-gold/40"
                  />
                  <div>
                    <div className="font-semibold text-foreground">{t.name}</div>
                    <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{t.role}</div>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 py-20 md:py-36">
        <div className="grid md:grid-cols-2 gap-6">
          <Link to="/jobs" className="group rounded-2xl border border-border bg-card p-10 card-hover-gold">
            <Compass className="h-8 w-8 text-gold" />
            <h3 className="mt-6 font-display text-3xl">Find your next opportunity.</h3>
            <p className="mt-3 text-muted-foreground">Paid gigs, sessions, tours and full-time roles posted by labels and artists.</p>
            <span className="mt-6 inline-flex items-center gap-1 text-gold font-semibold">Browse opportunities <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" /></span>
          </Link>
          <Link to="/list-yourself" className="group rounded-2xl bg-gradient-to-br from-tropical to-tropical/60 border border-tropical p-10 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-gold/20 blur-2xl" />
            <UserPlus className="h-8 w-8 text-gold" />
            <h3 className="mt-6 font-display text-3xl text-foreground">Join the network.</h3>
            <p className="mt-3 text-foreground/80">Free to start. Build your profile in under five minutes and get discovered.</p>
            <span className="mt-6 inline-flex items-center gap-1 text-gold font-semibold">Join Lakou Music <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" /></span>
          </Link>
        </div>
      </section>

      <AdvertiseSection />

      <NewsletterSection />
    </>
  );
}

type AdPackage = { name: string; price: string; cadence: string; featured?: boolean; features: string[] };
const AD_PACKAGES: AdPackage[] = [
  {
    name: "Starter",
    price: "$100",
    cadence: "/month",
    features: [
      "Banner ad on directory page",
      "500+ professional views",
      "Basic placement reporting",
    ],
  },
  {
    name: "Growth",
    price: "$300",
    cadence: "/month",
    featured: true,
    features: [
      "Homepage banner placement",
      "Newsletter mention",
      "Directory page ad",
      "Monthly performance report",
    ],
  },
  {
    name: "Premium",
    price: "$500",
    cadence: "/month",
    features: [
      "Everything in Growth",
      "Featured sponsor badge on site",
      "Dedicated newsletter spotlight",
      "Priority placement across pages",
    ],
  },
];

function AdvertiseSection() {
  const [pkg, setPkg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const company = String(fd.get("company") ?? "").trim();
    setSubmitting(true);
    const { error } = await supabase.from("advertiser_inquiries").insert({
      name: company,
      company,
      email: String(fd.get("email") ?? "").trim(),
      message: `[${pkg ?? "Unspecified"}] ${String(fd.get("message") ?? "").trim()}`,
    });
    setSubmitting(false);
    if (error) {
      toast.error("Could not submit", { description: error.message });
      return;
    }
    form.reset();
    setPkg(null);
    toast.success("Thanks — we'll be in touch within 2 business days.");
  }

  return (
    <section className="container mx-auto px-4 py-24 md:py-32">
      <div className="text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-gold">
          <Megaphone className="h-3 w-3" /> Reach Haiti's Music Industry
        </div>
        <h2 className="mt-6 font-display text-4xl md:text-5xl font-bold">Advertise on Lakou Music</h2>
        <p className="mt-4 text-lg text-muted-foreground leading-relaxed">
          Put your brand in front of Haiti's most active music professionals.
        </p>
      </div>

      <div className="mt-14 grid gap-6 md:grid-cols-3">
        {AD_PACKAGES.map((p) => (
          <div
            key={p.name}
            className={`relative rounded-2xl border bg-card p-8 flex flex-col transition-transform hover:-translate-y-1 ${
              p.featured ? "border-gold shadow-gold" : "border-border"
            }`}
          >
            {p.featured && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gold px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-foreground">
                Most Popular
              </span>
            )}
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">
              {p.name}
            </div>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="font-display text-5xl font-bold">{p.price}</span>
              <span className="text-muted-foreground">{p.cadence}</span>
            </div>
            <ul className="mt-6 space-y-3 text-sm flex-1">
              {p.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-gold mt-0.5 shrink-0" />
                  <span className="text-foreground/85">{f}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={() => setPkg(p.name)}
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-semibold text-gold-foreground hover:opacity-90"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <Dialog open={pkg !== null} onOpenChange={(o) => !o && setPkg(null)}>
        <DialogContent className="bg-background border border-gold/30 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Advertise on Lakou Music</DialogTitle>
            <DialogDescription>
              Tell us a little about your brand. We'll respond within 2 business days.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="grid gap-4 mt-2">
            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Company Name</label>
              <Input required name="company" maxLength={120} />
            </div>
            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email</label>
              <Input required type="email" name="email" maxLength={255} />
            </div>
            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Package Selected</label>
              <Input readOnly value={pkg ? `${pkg} — ${AD_PACKAGES.find(p => p.name === pkg)?.price}/mo` : ""} className="bg-muted" />
            </div>
            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Message</label>
              <Textarea required name="message" maxLength={1500} rows={4} placeholder="Tell us about your brand and goals." />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? "Sending…" : "Submit Inquiry"}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
