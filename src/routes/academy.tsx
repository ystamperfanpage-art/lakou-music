import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { Lock, Play, Mic, ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ProPaywallModal } from "@/components/ProPaywallModal";
import { useAuth, planAtLeast } from "@/lib/auth-context";
import heroBg from "@/assets/academy-hero.png";

const PREVIEW_YOUTUBE_ID = "ScMzIvxBSi4";

export const Route = createFileRoute("/academy")({
  component: AcademyPage,
  head: () => ({
    meta: [
      { title: "Lakou Academy — Unfiltered Conversations in Haitian Music" },
      {
        name: "description",
        content:
          "Premium video interviews with the artists, managers, producers, and label executives building Haitian music. Real talk, real knowledge.",
      },
    ],
  }),
});

const CATEGORIES = [
  "All",
  "Artists",
  "Managers",
  "Producers",
  "Label Executives",
  "Promoters",
  "Diaspora Stories",
  "Business of Music",
] as const;

type Episode = {
  title: string;
  guest: string;
  role: string;
  category: (typeof CATEGORIES)[number];
  duration: string;
  teaser: string;
  quote: string;
  free?: boolean;
};

const FEATURED: Episode = {
  title: "Building a Label From Nothing",
  guest: "Jean-Paul Mesidor",
  role: "Independent Label Owner",
  category: "Label Executives",
  duration: "52 min",
  teaser:
    "Jean-Paul broke down what it actually took to start a Haitian-owned label with no investors and no blueprint. The conversation goes deep on contracts, distribution, and the cost of staying independent.",
  quote: "The industry didn't have a door for us so we built our own.",
};

const EPISODES: Episode[] = [
  {
    title: "What I Wish I Knew Before Signing",
    guest: "Marlène Désir",
    role: "Recording Artist",
    category: "Artists",
    duration: "38 min",
    teaser: "",
    quote: "I signed the paper before I read the paper. Nobody warned me.",
  },
  {
    title: "Managing Haitian Artists in the Diaspora",
    guest: "Ricardo Blanc",
    role: "Artist Manager",
    category: "Managers",
    duration: "45 min",
    teaser: "",
    quote: "Managing a Haitian artist in Brooklyn is three jobs in one.",
  },
  {
    title: "How I Got My Music on Spotify Editorial Playlists",
    guest: "Nadine Joseph",
    role: "Independent Artist",
    category: "Artists",
    duration: "29 min",
    teaser: "",
    quote: "I pitched for two years before they answered. Two years.",
    free: true,
  },
  {
    title: "The Business of Kompa in 2025",
    guest: "Panel: 3 Industry Veterans",
    role: "Producers · Managers · Promoters",
    category: "Business of Music",
    duration: "61 min",
    teaser: "",
    quote: "Kompa never died. The industry around it just hadn't grown up yet.",
  },
  {
    title: "Producing Hits Without a Big Budget",
    guest: "DJ Kréyòl",
    role: "Producer",
    category: "Producers",
    duration: "41 min",
    teaser: "",
    quote: "A laptop, a 50-dollar mic, and patience. That's the whole studio.",
  },
  {
    title: "From Port-au-Prince to Montreal: Building a Music Career Across Borders",
    guest: "Sophie Lafortune",
    role: "Artist",
    category: "Diaspora Stories",
    duration: "33 min",
    teaser: "",
    quote: "Home is the audience. Everywhere else is the tour.",
    free: true,
  },
  {
    title: "What Labels Are Actually Looking For Right Now",
    guest: "Marcus Pierre",
    role: "A&R Director",
    category: "Label Executives",
    duration: "55 min",
    teaser: "",
    quote: "We're not looking for talent. Talent is everywhere. We're looking for clarity.",
  },
];

import { GUEST_PORTRAITS } from "@/lib/images";

function guestImage(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return GUEST_PORTRAITS[h % GUEST_PORTRAITS.length];
}

function Thumbnail({
  name,
  role,
  duration,
  large = false,
  onPlay,
  locked = false,
}: {
  name: string;
  role?: string;
  duration?: string;
  large?: boolean;
  onPlay?: () => void;
  locked?: boolean;
}) {
  return (
    <div
      className={`group/thumb relative w-full overflow-hidden rounded-xl bg-background ${
        large ? "aspect-[21/9]" : "aspect-video"
      }`}
    >
      <img
        src={guestImage(name)}
        alt={`Portrait of ${name}`}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover/thumb:scale-105"
      />
      {/* base darken so portrait stays cinematic */}
      <div className="absolute inset-0 bg-background/55" />
      {/* bottom-to-top gradient for text legibility */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/85 via-35% to-black/20" />

      {/* lock — top left */}
      {locked && (
        <span
          className="absolute top-3 left-3 inline-flex items-center justify-center rounded-md bg-background/70 backdrop-blur-sm border border-gold/40 p-1.5 text-gold shadow-gold"
          aria-label="Pro members only"
        >
          <Lock className={large ? "h-4 w-4" : "h-3.5 w-3.5"} />
        </span>
      )}

      {/* duration — top right */}
      {duration && (
        <span className="absolute top-3 right-3 rounded-full bg-background/75 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-foreground/90 tabular-nums">
          {duration}
        </span>
      )}

      {/* centered gold play button */}
      <button
        type="button"
        onClick={onPlay}
        aria-label={locked ? "Pro members only" : `Play ${name}`}
        className="absolute inset-0 flex items-center justify-center focus:outline-none"
      >
        <span
          className={`flex items-center justify-center rounded-full bg-gold text-gold-foreground shadow-gold ring-1 ring-gold/40 transition-transform duration-300 group-hover/thumb:scale-110 ${
            large ? "h-20 w-20 md:h-24 md:w-24" : "h-14 w-14"
          }`}
        >
          {locked ? (
            <Lock className={large ? "h-8 w-8" : "h-5 w-5"} />
          ) : (
            <Play className={large ? "h-9 w-9 fill-current ml-1" : "h-6 w-6 fill-current ml-0.5"} />
          )}
        </span>
      </button>

      {/* name + role — bottom left */}
      <div className={`absolute inset-x-0 bottom-0 px-5 pb-4 md:px-7 md:pb-6 ${large ? "md:px-10 md:pb-8" : ""}`}>
        <h3
          className={`font-display font-bold text-foreground leading-[0.95] tracking-tight ${
            large ? "text-4xl md:text-6xl" : "text-2xl md:text-3xl"
          }`}
          style={{ textShadow: "0 4px 24px rgba(0,0,0,0.85)" }}
        >
          {name}
        </h3>
        {role && (
          <p
            className={`mt-1.5 font-sans font-medium text-gold ${
              large ? "text-sm md:text-base tracking-wide" : "text-xs md:text-sm"
            }`}
            style={{ textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}
          >
            {role}
          </p>
        )}
      </div>
    </div>
  );
}

function AcademyPage() {
  const navigate = useNavigate();
  const { user, plan } = useAuth();
  const { t } = useI18n();
  const hasFullAccess = !!user && planAtLeast(plan, "pro");

  const [filter, setFilter] = useState<(typeof CATEGORIES)[number]>("All");
  const [submitting, setSubmitting] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);

  const filtered = useMemo(
    () => (filter === "All" ? EPISODES : EPISODES.filter((e) => e.category === filter)),
    [filter],
  );

  const openPreview = () => setVideoOpen(true);
  const openPaywall = () => {
    if (!user) {
      toast.info("Sign in to watch full episodes");
      navigate({ to: "/login" });
      return;
    }
    setPaywallOpen(true);
  };
  // Pro+ members get the full episode (currently same player as preview).
  const watchFull = () => setVideoOpen(true);
  const onPlayPaid = hasFullAccess ? watchFull : openPaywall;

  async function handleApply(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const link = String(fd.get("link") ?? "").trim();
    const isUrl = /^https?:\/\//i.test(link);
    setSubmitting(true);
    const { error } = await supabase.from("academy_applications").insert({
      name: String(fd.get("name") ?? "").trim(),
      role: String(fd.get("role") ?? "").trim(),
      instagram: isUrl ? null : link || null,
      website: isUrl ? link : null,
      why: String(fd.get("story") ?? "").trim(),
    });
    setSubmitting(false);
    if (error) {
      toast.error("Could not submit", { description: error.message });
      return;
    }
    form.reset();
    toast.success("Application received. We'll be in touch within a week.");
  }

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden min-h-[60vh] md:min-h-[85vh] flex items-center">
        {/* Background image */}
        <img
          src={heroBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-[30%_center] md:object-center"
        />
        {/* Directional dark overlay: light at top, mid at center, dark at bottom */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.45) 50%, rgba(0,0,0,0.75) 85%, #0D0D0D 100%)",
          }}
        />
        {/* Candle glow — radial from bottom center, flickering */}
        <div
          className="absolute inset-0 pointer-events-none animate-candle-flicker"
          style={{
            background:
              "radial-gradient(ellipse 55% 45% at 50% 100%, rgba(180,120,0,0.18), rgba(180,120,0,0.08) 40%, transparent 70%)",
          }}
        />

        <div className="container relative mx-auto px-4 py-20 md:py-28 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-background/30 backdrop-blur-sm px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">
            <Mic className="h-3.5 w-3.5" /> Lakou Academy
          </div>
          <h1
            className="mt-8 font-display text-5xl md:text-7xl lg:text-8xl font-bold leading-[0.95]"
            style={{ textShadow: "0 4px 30px rgba(0,0,0,0.7)" }}
          >
            <span className="italic text-foreground">Lakou</span>{" "}
            <span className="italic text-gold">Academy</span>
          </h1>
          <p
            className="mx-auto mt-6 max-w-2xl text-lg md:text-xl text-foreground/90 leading-relaxed"
            style={{ textShadow: "0 2px 16px rgba(0,0,0,0.8)" }}
          >
            Unfiltered conversations with the people building Haitian music. Artists, managers, label executives, producers, promoters — real talk, real knowledge.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              to="/pricing"
              className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 text-sm font-semibold text-gold-foreground shadow-gold hover:opacity-90"
            >
              Start Watching — Join Pro <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#episodes"
              className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-background/20 backdrop-blur-sm px-7 py-3.5 text-sm font-semibold text-foreground hover:bg-background/10"
            >
              Preview Free Episodes
            </a>
          </div>
        </div>
      </section>

      {/* ACCESS BANNER */}
      <section className="relative z-10 bg-gold text-gold-foreground">
        <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-3 px-4 py-4">
          <p className="text-sm md:text-[15px] font-medium">
            🔒 Full episodes are exclusive to Pro and Industry members. Free members get access to previews only.
          </p>
          <Link
            to="/pricing"
            className="inline-flex items-center gap-2 rounded-full bg-background px-5 py-2 text-xs font-bold uppercase tracking-wider text-foreground hover:opacity-90"
          >
            Upgrade Now <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* INTERVIEW CARDS WRAPPER — subtle noise texture over dark bg */}
      <div className="relative bg-background">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03] mix-blend-overlay"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.9) 1px, transparent 0)",
            backgroundSize: "3px 3px",
          }}
        />

        {/* FEATURED */}
        <section className="container relative mx-auto px-4 pt-16 md:pt-20 pb-20" id="episodes">
          {/* Gold divider with vévé-inspired ornament */}
          <div className="mx-auto mb-14 flex max-w-3xl items-center gap-4">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-gold/60 to-gold/60" />
            <span className="font-display text-2xl text-gold leading-none select-none" aria-hidden="true">✦</span>
            <div className="h-px flex-1 bg-gradient-to-l from-transparent via-gold/60 to-gold/60" />
          </div>

          <div className="mb-12 text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">This Week</div>
            <h2 className="mt-4 font-display text-4xl md:text-5xl font-bold leading-[1.05]">
              <span className="italic">Inside the</span> <span className="italic text-gold">Industry</span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base md:text-lg text-muted-foreground leading-relaxed">
              Real conversations. No filter. Straight from the people building Haitian music.
            </p>
          </div>

          <div className="group cursor-pointer">
            <div
              className="relative rounded-xl"
              style={{ boxShadow: "0 0 30px rgba(200,151,42,0.25)" }}
            >
              <Thumbnail
                name={FEATURED.guest}
                role={FEATURED.role}
                duration={FEATURED.duration}
                large
                locked={!hasFullAccess}
                onPlay={onPlayPaid}
              />
              <span className="absolute top-5 left-1/2 -translate-x-1/2 rounded-sm bg-gold px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-gold-foreground shadow-gold">
                Featured
              </span>
            </div>

          <div className="mt-8 grid gap-8 md:grid-cols-[1fr_auto] items-end">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">
                {FEATURED.category}
              </div>
              <h2 className="mt-3 font-display text-3xl md:text-5xl font-bold leading-tight">
                {FEATURED.title}
              </h2>
              <p className="mt-3 text-lg text-foreground/80">
                {FEATURED.guest} <span className="text-muted-foreground">— {FEATURED.role}</span>
              </p>
              <p className="mt-5 max-w-2xl text-muted-foreground leading-relaxed">{FEATURED.teaser}</p>
              <p className="mt-6 font-display italic text-xl text-gold border-l-2 border-gold/60 pl-4 max-w-2xl">
                "{FEATURED.quote}"
              </p>
            </div>
            <button onClick={onPlayPaid} className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 text-sm font-semibold text-gold-foreground shadow-gold hover:opacity-90 whitespace-nowrap">
              {hasFullAccess ? <Play className="h-4 w-4 fill-current" /> : <Lock className="h-4 w-4" />}
              {hasFullAccess ? "Watch Full Episode" : "Watch Full Episode — Pro Members Only"}
            </button>
          </div>
        </div>
      </section>

      {/* FILTER */}
      <section className="border-y border-border/60 bg-card/40">
        <div className="container mx-auto px-4 py-5">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const active = filter === c;
              return (
                <button
                  key={c}
                  onClick={() => setFilter(c)}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "border-gold bg-gold text-gold-foreground"
                      : "border-border text-muted-foreground hover:text-foreground hover:border-gold/40"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* GRID */}
      <section className="container mx-auto px-4 py-20">
        <div className="grid gap-10 md:grid-cols-2">
          {filtered.map((ep) => (
            <article key={ep.title} className="group cursor-pointer">
              <div className="relative">
                <Thumbnail
                  name={ep.guest}
                  role={ep.role}
                  duration={ep.duration}
                  locked={!ep.free && !hasFullAccess}
                  onPlay={ep.free ? openPreview : onPlayPaid}
                />
                <span className="absolute bottom-3 right-3 rounded-sm bg-gold/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-foreground shadow-gold">
                  {ep.category}
                </span>
              </div>

              <div className="mt-6">
                <h3 className="font-display text-2xl font-bold leading-snug group-hover:text-gold transition-colors">
                  {ep.title}
                </h3>
                <p className="mt-2 text-sm text-foreground/80">
                  {ep.guest} <span className="text-muted-foreground">— {ep.role}</span>
                </p>
                <p className="mt-4 font-display italic text-base text-gold/90 border-l-2 border-gold/40 pl-4">
                  "{ep.quote}"
                </p>

                {ep.free ? (
                  <button onClick={openPreview} className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground hover:opacity-90">
                    <Play className="h-4 w-4 fill-current" /> Watch Preview
                  </button>
                ) : hasFullAccess ? (
                  <button onClick={watchFull} className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground hover:opacity-90">
                    <Play className="h-4 w-4 fill-current" /> Watch Full Episode
                  </button>
                ) : (
                  <button onClick={openPaywall} className="mt-5 inline-flex items-center gap-2 rounded-full border border-gold/50 px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-gold/10">
                    <Lock className="h-4 w-4" /> Unlock with Pro
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
      </div>



      {/* PULL QUOTE */}
      <section className="relative overflow-hidden border-y border-border/60">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at center, oklch(0.74 0.12 68 / 0.12), transparent 70%), linear-gradient(180deg, oklch(0.10 0.003 60), oklch(0.13 0.003 60))",
          }}
        />
        <div className="container relative mx-auto px-4 py-28 text-center">
          <p className="mx-auto max-w-4xl font-display italic text-3xl md:text-5xl lg:text-6xl text-gold leading-tight">
            "The knowledge was always there. Now it has a home."
          </p>
          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">
            — Lakou Music Academy
          </p>
        </div>
      </section>

      {/* SUBMIT */}
      <section className="container mx-auto px-4 py-24">
        <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-10 md:p-14 shadow-glow">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-gold">
              <Mic className="h-3 w-3" /> Be a Guest
            </div>
            <h2 className="mt-6 font-display text-4xl md:text-5xl font-bold">Are You an Industry Voice?</h2>
            <p className="mx-auto mt-4 max-w-xl text-muted-foreground leading-relaxed">
              If you have built something real in the Haitian music world we want to hear your story. Apply to be featured on Lakou Academy.
            </p>
          </div>

          <form onSubmit={handleApply} className="mt-10 grid gap-5">
            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Name</label>
              <Input required name="name" maxLength={120} placeholder="Your full name" />
            </div>
            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Role / Title</label>
              <Input required name="role" maxLength={120} placeholder="e.g. Producer, Label Owner, Manager" />
            </div>
            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Instagram or Website</label>
              <Input required name="link" maxLength={200} placeholder="@handle or https://" />
            </div>
            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Why your story matters</label>
              <Textarea required name="story" maxLength={1500} rows={5} placeholder="Tell us what you've built and what you'd talk about." />
            </div>
            <Button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full rounded-full bg-gold py-6 text-sm font-semibold text-gold-foreground hover:bg-gold/90 hover:text-gold-foreground"
            >
              {submitting ? "Sending…" : "Apply to Be Featured"}
            </Button>
          </form>
        </div>
      </section>

      <ProPaywallModal open={paywallOpen} onOpenChange={setPaywallOpen} />
      <VideoModal open={videoOpen} onClose={() => setVideoOpen(false)} youtubeId={PREVIEW_YOUTUBE_ID} />
    </div>
  );
}

function VideoModal({
  open,
  onClose,
  youtubeId,
}: {
  open: boolean;
  onClose: () => void;
  youtubeId: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/95 backdrop-blur-sm animate-page-fade">
      <button
        onClick={onClose}
        aria-label="Close video"
        className="absolute top-6 right-6 inline-flex h-12 w-12 items-center justify-center rounded-full bg-gold text-gold-foreground shadow-gold hover:opacity-90 transition"
      >
        <X className="h-6 w-6" />
      </button>
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden
      />
      <div className="relative z-10 w-full max-w-5xl mx-4 aspect-video rounded-xl overflow-hidden border border-gold/30 shadow-[0_0_80px_-10px_oklch(0.74_0.12_68/0.5)]">
        <iframe
          src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0`}
          title="Lakou Academy preview"
          allow="accelerated-2d-canvas; autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
        />
      </div>
    </div>
  );
}
