import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Wand2, Play, Heart, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Row = {
  id: string;
  artist_name: string;
  artist_slug: string;
  track_title: string;
  genre: string;
  location: string | null;
  photo_url: string | null;
  play_count: number;
  vote_count: number;
  survival_score: number;
  mood_tags: string[] | null;
};

type Vibe = {
  key: string;
  label: string;
  emoji: string;
  // Genre values to match against DB
  genres: string[];
  // Mood/keyword hints used as fallback ranking signal
  keywords: string[];
};

const VIBES: Vibe[] = [
  { key: "kompa", label: "Kompa", emoji: "💛", genres: ["Kompa"], keywords: ["kompa", "smooth", "love"] },
  { key: "raboday", label: "Rabòday", emoji: "🔥", genres: ["Other", "Kompa"], keywords: ["raboday", "rabòday", "party", "hype", "street"] },
  { key: "afro", label: "Afro", emoji: "🌍", genres: ["Afro-Kompa"], keywords: ["afro", "afrobeats", "party"] },
  { key: "rap", label: "Rap Kreyòl", emoji: "🎤", genres: ["Rap Kreyòl"], keywords: ["rap", "street", "conscious", "hype"] },
  { key: "gospel", label: "Gospel", emoji: "🙏", genres: ["Other", "Rasin"], keywords: ["gospel", "spiritual", "praise", "worship"] },
  { key: "zouk", label: "Zouk", emoji: "💃", genres: ["Zouk"], keywords: ["zouk", "love", "smooth", "emotional"] },
];

function score(r: Row, vibe: Vibe): number {
  const inGenre = vibe.genres.includes(r.genre) ? 1 : 0;
  const tags = (r.mood_tags ?? []).map((t) => t.toLowerCase());
  const haystack = [
    r.track_title?.toLowerCase() ?? "",
    r.artist_name?.toLowerCase() ?? "",
    ...tags,
  ].join(" ");
  const keywordHits = vibe.keywords.reduce(
    (n, k) => (haystack.includes(k.toLowerCase()) ? n + 1 : n),
    0,
  );
  const popularity = r.vote_count * 3 + r.play_count;
  // Genre match dominates; keyword & popularity blend the rest.
  return inGenre * 10_000 + keywordHits * 1_500 + popularity;
}

export function VibeRecommenderSection() {
  const [active, setActive] = useState<Vibe>(VIBES[0]);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("snippets")
        .select(
          "id, artist_name, artist_slug, track_title, genre, location, photo_url, play_count, vote_count, survival_score, mood_tags",
        )
        .in("status", ["approved", "kept"])
        .limit(200);
      if (!alive) return;
      setRows((data ?? []) as Row[]);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const picks = useMemo(() => {
    const scored = rows
      .map((r) => ({ r, s: score(r, active) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 6);
    return scored.map((x) => x.r);
  }, [rows, active]);

  return (
    <section className="border-y border-gold/20 bg-card/30">
      <div className="container mx-auto px-4 py-20 md:py-28">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">
            <Wand2 className="h-3 w-3" /> AI Recommendations
          </div>
          <h2 className="mt-4 font-display text-4xl md:text-5xl font-bold">
            Find your vibe.
          </h2>
          <p className="mt-3 text-muted-foreground">
            Pick a sound and we'll match you with artists ranked by genre fit, mood and momentum.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          {VIBES.map((v) => {
            const isActive = v.key === active.key;
            return (
              <button
                key={v.key}
                onClick={() => setActive(v)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                  isActive
                    ? "border-gold bg-gold text-gold-foreground"
                    : "border-border bg-background/40 text-foreground hover:border-gold/60"
                }`}
              >
                <span>{v.emoji}</span> {v.label}
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-40 rounded-xl border border-border bg-card/40 animate-pulse" />
            ))
          ) : picks.length === 0 ? (
            <div className="col-span-full rounded-xl border border-dashed border-border bg-background/40 p-10 text-center text-muted-foreground">
              No matches yet for <strong className="text-foreground">{active.label}</strong>. Try
              another vibe — new artists drop every week.
            </div>
          ) : (
            picks.map((s) => (
              <Link
                key={s.id}
                to="/discovery/$artistSlug"
                params={{ artistSlug: s.artist_slug }}
                className="group flex gap-4 rounded-xl border border-border bg-card p-4 card-hover-gold"
              >
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-gold/30 to-tropical/20">
                  {s.photo_url && (
                    <img
                      src={s.photo_url}
                      alt={s.artist_name}
                      loading="lazy"
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-lg truncate">{s.artist_name}</div>
                  <div className="text-xs text-muted-foreground truncate">{s.track_title}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span className="text-gold">{s.genre}</span>
                    {s.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {s.location}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Play className="h-3 w-3" />
                      {s.play_count.toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1 text-gold">
                      <Heart className="h-3 w-3" />
                      {s.vote_count.toLocaleString()}
                    </span>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
