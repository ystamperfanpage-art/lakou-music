import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { useMemo, useRef, useState, useEffect } from "react";
import { Play, Pause, ShoppingCart, Sparkles, Lock } from "lucide-react";
import { toast } from "sonner";
import { DistributionBanner } from "@/components/DistributionBanner";
import { useAuth } from "@/lib/auth-context";
import { BEAT_THUMBS } from "@/lib/images";
import marketplaceHero from "@/assets/marketplace-hero.png";

export const Route = createFileRoute("/marketplace")({
  head: () => ({
    meta: [
      { title: "Marketplace — Lakou Music" },
      { name: "description", content: "Browse, preview and buy beats from Haitian producers — Kompa, Trap, Afrobeats, Rasin, Zouk." },
      { property: "og:title", content: "Lakou Music Marketplace" },
      { property: "og:description", content: "Beats by Haitian producers. Preview, license, release." },
    ],
  }),
  component: MarketplacePage,
});

type Beat = {
  id: string;
  title: string;
  producer: string;
  genres: string[];
  price: number;
  bpm: number;
  // a public preview audio URL
  audio: string;
};

const GENRES = ["Kompa", "Trap", "Afrobeats", "Rasin", "Zouk"] as const;

// Public domain / royalty-free short clips used purely for the preview demo.
const SAMPLE = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";
const SAMPLE2 = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3";
const SAMPLE3 = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3";

const BEATS: Beat[] = [
  { id: "b1", title: "Soley Leve", producer: "Manno Productions", genres: ["Kompa", "Rasin"], price: 149, bpm: 102, audio: SAMPLE },
  { id: "b2", title: "Lakou Nights", producer: "DJ Karayib", genres: ["Kompa", "Zouk"], price: 99, bpm: 96, audio: SAMPLE2 },
  { id: "b3", title: "Port-au-Drill", producer: "Kréyòl Sound", genres: ["Trap"], price: 79, bpm: 142, audio: SAMPLE3 },
  { id: "b4", title: "Boukman Drum", producer: "Studio Soley", genres: ["Rasin", "Afrobeats"], price: 199, bpm: 110, audio: SAMPLE },
  { id: "b5", title: "Kreyòl Bounce", producer: "Reggie Mix", genres: ["Afrobeats", "Trap"], price: 129, bpm: 108, audio: SAMPLE2 },
  { id: "b6", title: "Jacmel Sunset", producer: "Naïka Plume", genres: ["Zouk"], price: 89, bpm: 92, audio: SAMPLE3 },
  { id: "b7", title: "Twoubadou 2099", producer: "Lakou Records", genres: ["Kompa"], price: 159, bpm: 100, audio: SAMPLE },
  { id: "b8", title: "Vodou Switch", producer: "Manno Productions", genres: ["Rasin", "Trap"], price: 249, bpm: 138, audio: SAMPLE2 },
  { id: "b9", title: "Konpa Lwa", producer: "DJ Karayib", genres: ["Kompa"], price: 119, bpm: 98, audio: SAMPLE3 },
];

const MAX_PRICE = 300;

function MarketplacePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useI18n();
  const [genre, setGenre] = useState<string>("All");
  const [maxPrice, setMaxPrice] = useState<number>(MAX_PRICE);
  const [playing, setPlaying] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (stopTimer.current) window.clearTimeout(stopTimer.current);
      audioRef.current?.pause();
    };
  }, []);

  const filtered = useMemo(
    () => BEATS.filter((b) => (genre === "All" || b.genres.includes(genre)) && b.price <= maxPrice),
    [genre, maxPrice],
  );

  function togglePreview(b: Beat) {
    if (playing === b.id) {
      audioRef.current?.pause();
      setPlaying(null);
      if (stopTimer.current) window.clearTimeout(stopTimer.current);
      return;
    }
    if (!audioRef.current) audioRef.current = new Audio();
    audioRef.current.src = b.audio;
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(() => toast.error("Preview unavailable"));
    setPlaying(b.id);
    if (stopTimer.current) window.clearTimeout(stopTimer.current);
    stopTimer.current = window.setTimeout(() => {
      audioRef.current?.pause();
      setPlaying((p) => (p === b.id ? null : p));
    }, 30_000);
  }

  function buy(b: Beat) {
    if (!user) {
      toast.info("Sign in to buy beats");
      navigate({ to: "/login" });
      return;
    }
    toast.success(`Added "${b.title}" to cart`, { description: `${b.producer} · $${b.price}` });
  }

  return (
    <section className="container mx-auto px-4 py-16">
      {/* Cinematic banner */}
      <div className="relative mb-10 overflow-hidden rounded-3xl border border-border min-h-[420px] md:min-h-[520px]">
        <img
          src={marketplaceHero}
          alt="Haitian beatmaker producing in a dark studio with Haiti flag"
          className="absolute inset-0 h-full w-full object-cover scale-105"
          loading="eager"
        />
        <div className="absolute inset-0" style={{ backgroundColor: "rgba(0,0,0,0.4)" }} />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-transparent" />
        <div className="relative px-6 md:px-12 py-16 md:py-28 max-w-3xl">
          <div className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Marketplace</div>
          <h1 className="mt-4 font-display text-5xl md:text-6xl font-bold text-foreground">{t("market.title")}</h1>
          <p className="mt-4 text-foreground/85 text-lg">{t("market.lead")}</p>
        </div>
      </div>

      {/* Seller banner */}
      <div className="relative overflow-hidden rounded-2xl border border-gold/40 bg-gradient-to-r from-gold/15 via-tropical/20 to-gold/10 p-6 md:p-7">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="hidden md:inline-flex h-12 w-12 items-center justify-center rounded-full bg-gold text-gold-foreground">
              <Sparkles className="h-6 w-6" />
            </span>
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">For Producers</div>
              <h2 className="mt-1 font-display text-2xl md:text-3xl">Sell Your Beats on Lakou Music</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                We take <span className="text-foreground font-semibold">15% commission.</span> You keep <span className="text-gold font-semibold">85%.</span>
              </p>
            </div>
          </div>
          <button
            onClick={() => toast.success("Producer signup coming soon", { description: "We'll email you when uploads open." })}
            className="inline-flex items-center justify-center rounded-full bg-gold px-6 py-3 font-semibold text-gold-foreground hover:opacity-90 whitespace-nowrap"
          >
            Start Selling
          </button>
        </div>
      </div>


      <div className="mt-8">
        <DistributionBanner source="marketplace" />
      </div>

      {/* Filter bar */}
      <div className="mt-10 rounded-2xl border border-border bg-card p-5 md:p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(["All", ...GENRES] as const).map((g) => {
              const active = g === genre;
              return (
                <button
                  key={g}
                  onClick={() => setGenre(g)}
                  className={`rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                    active
                      ? "border-gold bg-gold text-gold-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-4 md:min-w-[280px]">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground whitespace-nowrap">Max price</div>
            <input
              type="range"
              min={50}
              max={MAX_PRICE}
              step={10}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="flex-1 accent-gold"
            />
            <div className="font-display text-lg text-gold tabular-nums w-14 text-right">${maxPrice}</div>
          </div>
        </div>
      </div>

      {/* Beat grid */}
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((b) => {
          const isPlaying = playing === b.id;
          return (
            <article
              key={b.id}
              className="group relative flex flex-col rounded-2xl border border-border bg-card p-6 card-hover-gold"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <img
                    src={BEAT_THUMBS[parseInt(b.id.replace(/\D/g, ""), 10) % BEAT_THUMBS.length]}
                    alt={`${b.title} cover art`}
                    loading="lazy"
                    className="h-20 w-20 flex-shrink-0 rounded-xl object-cover ring-1 ring-border"
                  />
                  <div className="min-w-0">
                    <h3 className="font-display text-2xl leading-tight truncate">{b.title}</h3>
                    <div className="mt-1 text-sm text-muted-foreground truncate">{b.producer} · {b.bpm} BPM</div>
                  </div>
                </div>
                <div className="font-display text-2xl text-gold tabular-nums">${b.price}</div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {b.genres.map((g) => (
                  <span key={g} className="rounded-full border border-gold/30 bg-gold/5 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold">
                    {g}
                  </span>
                ))}
              </div>

              <div className="mt-6 grid grid-cols-2 gap-2">
                <button
                  onClick={() => togglePreview(b)}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-background px-4 py-2.5 text-sm font-semibold hover:border-gold hover:text-gold transition-colors"
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isPlaying ? "Stop" : "Preview"}
                </button>
                <button
                  onClick={() => buy(b)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gold px-4 py-2.5 text-sm font-semibold text-gold-foreground hover:opacity-90"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Buy Beat
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="mt-16 text-center text-muted-foreground">No beats match those filters yet.</div>
      )}
    </section>
  );
}
