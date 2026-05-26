import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Crown, Flame, Play, Share2 } from "lucide-react";
import { listChampions } from "@/lib/champions.functions";

import { Button } from "@/components/ui/button";

const championsQuery = queryOptions({
  queryKey: ["champions", "all"],
  queryFn: () => listChampions(),
});

export const Route = createFileRoute("/champions")({
  head: () => ({
    meta: [
      { title: "Hall of Fame — Lakou Music Weekly Champions" },
      {
        name: "description",
        content: "Every artist who survived 14 or 30 days at the top of Lakou Music — Haiti's underground music network.",
      },
      { property: "og:title", content: "Lakou Music — Hall of Fame" },
      { property: "og:description", content: "Every artist who earned the top spot on Lakou Music." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(championsQuery),
  component: ChampionsPage,
});

function ChampionsPage() {
  const { data } = useSuspenseQuery(championsQuery);

  return (
    <div className="container mx-auto px-4 py-12 max-w-6xl">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-3 text-gold mb-4">
            <Crown className="w-8 h-8" />
            <span className="text-xs uppercase tracking-[0.3em]">Hall of Fame</span>
            <Crown className="w-8 h-8" />
          </div>
          <h1 className="font-display text-4xl md:text-6xl text-foreground mb-3">Lakou Music Champions</h1>
          <p className="text-foreground/70 text-lg max-w-2xl mx-auto">Every artist who earned the top spot.</p>
        </div>

        {/* Full Champions */}
        <section className="mb-16">
          <div className="flex items-center gap-3 mb-6">
            <Crown className="w-6 h-6 text-gold" />
            <h2 className="font-display text-2xl md:text-3xl text-foreground">Full Champions — 30 Days at the Top</h2>
          </div>
          <p className="text-foreground/60 mb-6">These artists survived 30 consecutive days voted by Haiti's music industry.</p>
          {data.fullChampions.length === 0 ? (
            <div className="rounded-2xl border border-gold/30 bg-background/40 p-8 text-center text-foreground/60">
              The first Full Champion is coming. Could be you.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.fullChampions.map((c: any) => (
                <ChampionCard key={c.id} c={c} variant="full" />
              ))}
            </div>
          )}
        </section>

        {/* 14 Day Achievers */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <Flame className="w-6 h-6 text-orange-400" />
            <h2 className="font-display text-2xl md:text-3xl text-foreground">14 Day Achievers</h2>
          </div>
          <p className="text-foreground/60 mb-6">These artists hit 14 days at the top — halfway to Full Champion.</p>
          {data.fourteenDay.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-background/40 p-8 text-center text-foreground/60">
              No 14-day achievers yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.fourteenDay.map((c: any) => (
                <ChampionCard key={c.id} c={c} variant="14" />
              ))}
            </div>
          )}
        </section>
    </div>
  );
}

function ChampionCard({ c, variant }: { c: any; variant: "full" | "14" }) {
  const gold = variant === "full";
  const dateStr = new Date(c.achieved_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  const shareImage = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${c.artist_name} — Lakou Music Champion`,
          text: `${c.artist_name} is in the Lakou Music Hall of Fame.`,
          url: `https://lakoumusic.com/champions`,
        });
      } catch {
        /* user cancelled */
      }
    } else {
      navigator.clipboard.writeText(`https://lakoumusic.com/champions`);
    }
  };

  return (
    <div className={`rounded-2xl border ${gold ? "border-gold/60 bg-gradient-to-br from-gold/10 to-background/0" : "border-orange-400/40 bg-background/40"} p-5 overflow-hidden`}>
      <div className="flex items-center justify-between mb-3">
        <span className={`text-xs uppercase tracking-wider font-semibold ${gold ? "text-gold" : "text-orange-400"}`}>
          {gold ? "👑 Full Champion" : "🔥 14 Day Achiever"}
        </span>
        <span className="text-xs text-foreground/50">{dateStr}</span>
      </div>
      {c.photo_url ? (
        <img src={c.photo_url} alt={c.artist_name} className="w-full aspect-square object-cover rounded-xl mb-4" />
      ) : (
        <div className={`w-full aspect-square rounded-xl mb-4 flex items-center justify-center ${gold ? "bg-gold/10" : "bg-orange-400/10"}`}>
          {gold ? <Crown className="w-12 h-12 text-gold" /> : <Flame className="w-12 h-12 text-orange-400" />}
        </div>
      )}
      <h3 className="font-display text-xl text-foreground">{c.artist_name}</h3>
      <div className="text-sm text-foreground/60 mb-3">
        {c.genre}{c.city ? ` · ${c.city}` : ""}
      </div>
      <div className="grid grid-cols-3 gap-2 text-center mb-4">
        <Stat label="Plays" value={c.total_plays} />
        <Stat label="Votes" value={c.total_votes} />
        <Stat label="Days" value={c.days_survived} />
      </div>
      <div className="flex gap-2">
        {c.snippet_mp3_url && (
          <Button asChild variant="outline" size="sm" className="flex-1 border-gold/40 text-gold hover:bg-gold/10">
            <a href={c.snippet_mp3_url} target="_blank" rel="noreferrer">
              <Play className="w-3 h-3 mr-1" /> Listen
            </a>
          </Button>
        )}
        {c.artist_slug && (
          <Button asChild variant="outline" size="sm" className="flex-1">
            <Link to="/discovery/$artistSlug" params={{ artistSlug: c.artist_slug }}>Profile</Link>
          </Button>
        )}
        <Button onClick={shareImage} variant="ghost" size="sm" className="px-2">
          <Share2 className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-background/40 border border-white/10 p-2">
      <div className="text-sm text-gold font-display tabular-nums">{value.toLocaleString()}</div>
      <div className="text-[10px] uppercase tracking-wider text-foreground/50">{label}</div>
    </div>
  );
}
