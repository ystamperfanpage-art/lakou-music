import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Flame, Play, Heart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Snip = {
  id: string;
  artist_name: string;
  artist_slug: string;
  track_title: string;
  genre: string;
  photo_url: string | null;
  play_count: number;
  vote_count: number;
  survival_score: number;
};

export function BreakingArtistsRow() {
  const [items, setItems] = useState<Snip[]>([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await supabase
        .from("snippets")
        .select("id, artist_name, artist_slug, track_title, genre, photo_url, play_count, vote_count, survival_score")
        .in("status", ["approved", "kept"])
        .order("survival_score", { ascending: false })
        .limit(12);
      if (alive && data) setItems(data as Snip[]);
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (items.length === 0) return null;
  const loop = [...items, ...items];

  return (
    <section className="border-y border-gold/20 bg-card/40 overflow-hidden">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-4">
          <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-gold">
            <Flame className="h-3 w-3" /> Breaking — Underground Artists to Watch
          </div>
          <Link to="/discovery" className="text-xs text-muted-foreground hover:text-gold transition">
            View all →
          </Link>
        </div>
      </div>
      <div className="relative group">
        <div className="flex gap-4 px-4 animate-[ticker_60s_linear_infinite] group-hover:[animation-play-state:paused] w-max">
          {loop.map((s, i) => (
            <Link
              key={`${s.id}-${i}`}
              to="/discovery/$artistSlug"
              params={{ artistSlug: s.artist_slug }}
              className="w-64 shrink-0 rounded-xl border border-border bg-card hover:border-gold/50 transition overflow-hidden"
            >
              <div className="relative h-40 bg-gradient-to-br from-gold/30 to-tropical/20">
                {s.photo_url && (
                  <img src={s.photo_url} alt={s.artist_name} className="h-full w-full object-cover" loading="lazy" />
                )}
              </div>
              <div className="p-3">
                <div className="font-display text-base truncate">{s.track_title}</div>
                <div className="text-xs text-muted-foreground truncate">
                  {s.artist_name} · {s.genre}
                </div>
                <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Play className="h-3 w-3" />{s.play_count}</span>
                  <span className="inline-flex items-center gap-1 text-gold"><Heart className="h-3 w-3" />{s.vote_count}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
      <style>{`@keyframes ticker { from { transform: translateX(0); } to { transform: translateX(-50%); } }`}</style>
    </section>
  );
}
