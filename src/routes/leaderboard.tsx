import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Trophy, Play, Heart, Flame, Share2 } from "lucide-react";
import { listLeaderboard } from "@/lib/snippets.functions";
import { toast } from "sonner";

function downloadShareCard(row: any, rank: number, metric: string, value: number) {
  const W = 1080, H = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  // bg
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#0D0D0D"); grad.addColorStop(1, "#1a1408");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // gold border
  ctx.strokeStyle = "#C8972A"; ctx.lineWidth = 6;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  // header
  ctx.fillStyle = "#C8972A";
  ctx.font = "600 24px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("LAKOU MUSIC · DISCOVERY", W / 2, 130);
  // rank
  ctx.fillStyle = "#C8972A";
  ctx.font = "700 200px Georgia, serif";
  ctx.fillText(`#${rank}`, W / 2, 380);
  // track title
  ctx.fillStyle = "#fff";
  ctx.font = "600 64px Georgia, serif";
  ctx.fillText(row.track_title.slice(0, 26), W / 2, 520);
  // artist
  ctx.fillStyle = "#d6d2c8";
  ctx.font = "400 36px Inter, sans-serif";
  ctx.fillText(`${row.artist_name} · ${row.genre}`, W / 2, 590);
  // metric
  ctx.fillStyle = "#C8972A";
  ctx.font = "700 120px Inter, sans-serif";
  ctx.fillText(String(value), W / 2, 800);
  ctx.fillStyle = "#a8a294";
  ctx.font = "400 32px Inter, sans-serif";
  ctx.fillText(metric.toUpperCase(), W / 2, 850);
  // footer
  ctx.fillStyle = "#7a7468";
  ctx.font = "400 24px Inter, sans-serif";
  ctx.fillText("lakoumusic.com/discovery", W / 2, 1000);

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${row.artist_slug}-rank-${rank}.png`;
    a.click(); URL.revokeObjectURL(url);
    toast.success("Share card downloaded");
  }, "image/png");
}

export const Route = createFileRoute("/leaderboard")({
  head: () => ({
    meta: [
      { title: "Leaderboard — Lakou Music Discovery" },
      { name: "description", content: "Top underground artists ranked by plays, votes, and survival score." },
    ],
  }),
  loader: () => listLeaderboard(),
  component: LeaderboardPage,
});

type Tab = "overall" | "mostPlayed" | "mostVoted";

function LeaderboardPage() {
  const data = Route.useLoaderData() as Awaited<ReturnType<typeof listLeaderboard>>;
  const [tab, setTab] = useState<Tab>("overall");
  const rows = data[tab];
  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: "overall", label: "Overall", icon: Flame },
    { key: "mostPlayed", label: "Most Played", icon: Play },
    { key: "mostVoted", label: "Most Voted", icon: Heart },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-12 md:py-16 max-w-4xl">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-gold mb-3">
            <Trophy className="h-4 w-4" /> Leaderboard
          </div>
          <h1 className="font-display text-4xl md:text-5xl">The Top 50</h1>
          <p className="mt-3 text-muted-foreground">Underground artists ranked by the community.</p>
        </div>

        <div className="flex justify-center gap-2 mb-8 border-b border-border pb-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm transition ${
                  active ? "bg-gold text-gold-foreground font-semibold" : "text-muted-foreground hover:text-foreground hover:bg-card"
                }`}
              >
                <Icon className="h-4 w-4" /> {t.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          {rows.length === 0 && (
            <p className="text-center text-muted-foreground py-12">No artists yet — be the first to post.</p>
          )}
          {rows.map((r: any, i: number) => (
            <Link
              key={r.id}
              to="/discovery/$artistSlug"
              params={{ artistSlug: r.artist_slug }}
              className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 hover:border-gold/40 transition"
            >
              <div
                className={`w-10 text-center font-display text-2xl ${
                  i === 0 ? "text-gold" : i < 3 ? "text-gold/70" : "text-muted-foreground"
                }`}
              >
                {i + 1}
              </div>
              {r.photo_url ? (
                <img src={r.photo_url} alt={r.artist_name} className="h-12 w-12 rounded-lg object-cover" />
              ) : (
                <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-gold/40 to-gold/10" />
              )}
              <div className="flex-1 min-w-0">
                <div className="font-display text-lg truncate">{r.track_title}</div>
                <div className="text-xs text-muted-foreground truncate">
                  {r.artist_name} · {r.genre}
                  {r.location ? ` · ${r.location}` : ""}
                </div>
              </div>
              <div className="text-right text-xs">
                <div className="text-gold font-semibold text-lg">
                  {tab === "overall" ? r.survival_score : tab === "mostPlayed" ? r.play_count : r.vote_count}
                </div>
                <div className="text-muted-foreground">
                  {tab === "overall" ? "score" : tab === "mostPlayed" ? "plays" : "votes"}
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  const metric = tab === "overall" ? "score" : tab === "mostPlayed" ? "plays" : "votes";
                  const value = tab === "overall" ? r.survival_score : tab === "mostPlayed" ? r.play_count : r.vote_count;
                  downloadShareCard(r, i + 1, metric, value);
                }}
                title="Download share card"
                className="ml-2 p-2 rounded-md text-muted-foreground hover:text-gold hover:bg-background transition"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
