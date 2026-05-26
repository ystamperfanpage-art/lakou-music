import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { TrendingUp, Play, Heart, Sparkles } from "lucide-react";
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
  approved_at: string | null;
  created_at: string;
};

type Ranked = Row & { trendScore: number; rank: number };

// AI-style weighted scoring: votes weighted heavier, recency boost decays over 7 days.
function rank(rows: Row[]): Ranked[] {
  const now = Date.now();
  const scored = rows.map((r) => {
    const ts = new Date(r.approved_at ?? r.created_at).getTime();
    const ageDays = Math.max(0, (now - ts) / 86_400_000);
    const recency = Math.max(0, 1 - ageDays / 14); // 0..1 over 14 days
    const engagement = r.vote_count * 4 + r.play_count * 1;
    const trendScore = engagement * (1 + recency * 0.75);
    return { ...r, trendScore, rank: 0 };
  });
  scored.sort((a, b) => b.trendScore - a.trendScore);
  scored.forEach((r, i) => (r.rank = i + 1));
  return scored;
}

export function TrendingArtistsSection() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await supabase
        .from("snippets")
        .select(
          "id, artist_name, artist_slug, track_title, genre, location, photo_url, play_count, vote_count, survival_score, approved_at, created_at",
        )
        .in("status", ["approved", "kept"])
        .order("survival_score", { ascending: false })
        .limit(60);
      if (!alive) return;
      setRows((data ?? []) as Row[]);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const top = useMemo(() => rank(rows).slice(0, 8), [rows]);

  if (!loading && top.length === 0) return null;

  return (
    <section className="container mx-auto px-4 py-20 md:py-28">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-10">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">
            <Sparkles className="h-3 w-3" /> AI-Ranked · Trending This Week
          </div>
          <h2 className="mt-4 font-display text-4xl md:text-5xl font-bold">
            Who Haiti is listening to.
          </h2>
          <p className="mt-3 text-muted-foreground max-w-xl">
            Ranked live by votes, plays and momentum — refreshed every time the page loads.
          </p>
        </div>
        <Link
          to="/discovery"
          className="text-sm font-semibold text-gold inline-flex items-center gap-1 hover:underline"
        >
          See full chart →
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(loading ? Array.from({ length: 8 }) : top).map((item, i) => {
          if (loading) {
            return (
              <div
                key={i}
                className="h-64 rounded-xl border border-border bg-card/40 animate-pulse"
              />
            );
          }
          const s = item as Ranked;
          return (
            <Link
              key={s.id}
              to="/discovery/$artistSlug"
              params={{ artistSlug: s.artist_slug }}
              className="group rounded-xl border border-border bg-card overflow-hidden card-hover-gold relative"
            >
              <div className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 rounded-full bg-background/85 backdrop-blur px-2.5 py-1 text-[11px] font-bold text-gold border border-gold/40">
                #{s.rank}
              </div>
              <div className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 rounded-full bg-gold/90 text-gold-foreground px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                <TrendingUp className="h-3 w-3" /> Hot
              </div>
              <div className="relative h-44 bg-gradient-to-br from-gold/30 to-tropical/20">
                {s.photo_url && (
                  <img
                    src={s.photo_url}
                    alt={s.artist_name}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                )}
              </div>
              <div className="p-4">
                <div className="font-display text-lg truncate">{s.track_title}</div>
                <div className="text-xs text-muted-foreground truncate">
                  {s.artist_name} · {s.genre}
                  {s.location ? ` · ${s.location}` : ""}
                </div>
                <div className="mt-3 flex items-center gap-4 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Play className="h-3 w-3" />
                    {s.play_count.toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1 text-gold">
                    <Heart className="h-3 w-3" />
                    {s.vote_count.toLocaleString()}
                  </span>
                  <span className="ml-auto text-[10px] uppercase tracking-wider text-foreground/50">
                    Score {Math.round(s.trendScore)}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
