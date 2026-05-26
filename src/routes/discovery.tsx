import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  listDiscoverySnippets,
  getMyVoteStatus,
  recordSnippetPlay,
  listSnippetBackers,
} from "@/lib/snippets.functions";
import { SnippetCard, type DiscoverySnippet } from "@/components/SnippetCard";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Flame, Crown } from "lucide-react";
import discoveryHero from "@/assets/discovery-hero.png";
import { WeeklyChallengeBanner } from "@/components/WeeklyChallengeBanner";
import { MyWeeklyVoteCard, type VoteStatus } from "@/components/MyWeeklyVoteCard";
import { LastWeekWinnerCard } from "@/components/LastWeekWinnerCard";
import { WeeklyPicksModal } from "@/components/WeeklyPicksModal";

export const Route = createFileRoute("/discovery")({
  head: () => ({
    meta: [
      { title: "The Weekly Challenge — Lakou Music" },
      { name: "description", content: "Underground artists. 14 days. One shot at making it. Vote in the weekly challenge on Lakou Music." },
    ],
  }),
  component: DiscoveryPage,
});

function DiscoveryPage() {
  const { user } = useAuth();
  const list = useServerFn(listDiscoverySnippets);
  const status = useServerFn(getMyVoteStatus);
  const playFn = useServerFn(recordSnippetPlay);
  const backersFn = useServerFn(listSnippetBackers);

  const [snippets, setSnippets] = useState<DiscoverySnippet[]>([]);
  const [weeklyVotes, setWeeklyVotes] = useState<Record<string, number>>({});
  const [totalThisWeek, setTotalThisWeek] = useState(0);
  const [voteStatus, setVoteStatus] = useState<VoteStatus | null>(null);
  const [playing, setPlaying] = useState<DiscoverySnippet | null>(null);
  const [filter, setFilter] = useState({ genre: "All", location: "All", lookingFor: "All", sort: "score" });
  const [backers, setBackers] = useState<Record<string, string[]>>({});
  const [picksOpen, setPicksOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const refresh = async () => {
    const [r, b] = await Promise.all([list(), backersFn()]);
    setSnippets(r.snippets as any);
    setWeeklyVotes(r.weeklyVotes);
    setTotalThisWeek(r.totalThisWeek);
    setBackers(b);
  };

  const refreshStatus = () => {
    if (!user) { setVoteStatus(null); return; }
    status().then((r) => setVoteStatus({
      plan: r.plan, limit: r.limit, used: r.used, remaining: r.remaining,
      wallet: r.wallet, paidThisWeek: r.paidThisWeek, spentCentsThisWeek: r.spentCentsThisWeek,
    })).catch(() => {});
  };

  useEffect(() => {
    refresh();
    const ch = supabase
      .channel("snippets-discovery")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "snippets" }, () => refresh())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  useEffect(() => { refreshStatus(); }, [user]);


  const top3 = useMemo(() => {
    return [...snippets]
      .filter((s) => s.status === "approved" || s.status === "kept")
      .sort((a, b) => (weeklyVotes[b.id] ?? 0) - (weeklyVotes[a.id] ?? 0))
      .slice(0, 3);
  }, [snippets, weeklyVotes]);

  const fullChampions = useMemo(
    () => snippets.filter((s) => s.status === "permanent" || s.status === "kept"),
    [snippets]
  );

  const goingFor30 = useMemo(
    () =>
      snippets
        .filter((s) => s.status === "approved" && (s.consecutive_days_in_top3 ?? 0) >= 14 && (s.consecutive_days_in_top3 ?? 0) < 30)
        .sort((a, b) => (b.consecutive_days_in_top3 ?? 0) - (a.consecutive_days_in_top3 ?? 0)),
    [snippets]
  );

  const buildingStreak = useMemo(
    () =>
      snippets
        .filter((s) => s.status === "approved" && (s.consecutive_days_in_top3 ?? 0) >= 1 && (s.consecutive_days_in_top3 ?? 0) < 14)
        .sort((a, b) => (b.consecutive_days_in_top3 ?? 0) - (a.consecutive_days_in_top3 ?? 0)),
    [snippets]
  );

  const fresh = useMemo(() => {
    let arr = snippets.filter((s) => s.status === "approved" && (s.consecutive_days_in_top3 ?? 0) === 0);
    if (filter.genre !== "All") arr = arr.filter((s) => s.genre === filter.genre);
    if (filter.location !== "All") arr = arr.filter((s) => s.location?.toLowerCase().includes(filter.location.toLowerCase()));
    if (filter.lookingFor !== "All") arr = arr.filter((s) => s.looking_for.includes(filter.lookingFor));
    arr.sort((a, b) => {
      switch (filter.sort) {
        case "votes": return b.vote_count - a.vote_count;
        case "plays": return b.play_count - a.play_count;
        case "newest": return (b.approved_at ?? "").localeCompare(a.approved_at ?? "");
        case "expiring": return (a.expires_at ?? "").localeCompare(b.expires_at ?? "");
        default: return b.survival_score - a.survival_score;
      }
    });
    return arr;
  }, [snippets, filter]);

  const expiringSoon = useMemo(
    () =>
      [...snippets]
        .filter((s) => s.status === "approved" && s.expires_at)
        .sort((a, b) => (a.expires_at ?? "").localeCompare(b.expires_at ?? ""))
        .slice(0, 3),
    [snippets]
  );

  const handlePlay = async (s: DiscoverySnippet) => {
    if (!audioRef.current) return;
    if (playing?.id === s.id && !audioRef.current.paused) {
      audioRef.current.pause();
      return;
    }
    audioRef.current.src = s.mp3_url;
    setPlaying(s);
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(() => {});
    playFn({ data: { snippetId: s.id } }).catch(() => {});
  };

  const weeklyRemaining = voteStatus?.remaining ?? 0;
  const walletBalance = voteStatus?.wallet ?? 0;

  return (
    <div className="min-h-screen bg-background pb-32">
      {/* Header */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center scale-105"
          style={{ backgroundImage: `url(${discoveryHero})` }}
          aria-hidden
        />
        <div className="absolute inset-0 bg-background/55" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-b from-background/10 via-background/20 to-background" aria-hidden />
        <div className="relative container mx-auto px-4 pt-24 md:pt-32 pb-12 max-w-6xl">
          <div className="text-xs uppercase tracking-[0.25em] text-gold mb-3">Discovery</div>
          <h1 className="font-display text-4xl md:text-6xl tracking-tight text-foreground">THE WEEKLY CHALLENGE</h1>
          <p className="mt-3 max-w-2xl text-foreground/80">
            Underground artists. 14 days. One shot at making it.
          </p>
        </div>
      </section>

      <section className="container mx-auto px-4 max-w-6xl -mt-4 space-y-5">
        <LastWeekWinnerCard />
        <WeeklyChallengeBanner totalThisWeek={totalThisWeek} />
        <MyWeeklyVoteCard status={voteStatus} onPurchaseComplete={refreshStatus} />
      </section>

      {/* Top 3 this week */}
      {top3.length > 0 && (
        <section className="relative mt-14 border-y border-gold/30 bg-gradient-to-b from-gold/10 via-background to-background py-12">
          <div className="container mx-auto px-4 max-w-6xl">
            <h2 className="font-display text-3xl flex items-center gap-2"><Crown className="h-6 w-6 text-gold" /> This Week — Top 3 Most Voted</h2>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {top3.map((s, i) => (
                <SnippetCard
                  key={s.id}
                  snippet={s}
                  rank={i + 1}
                  variant="feature"
                  onPlay={handlePlay}
                  isPlaying={playing?.id === s.id}
                  weeklyRemaining={weeklyRemaining}
                  walletBalance={walletBalance}
                  onVoted={refreshStatus}
                  onLastFreeVote={() => setPicksOpen(true)}
                  backers={backers[s.id]}
                />

              ))}
            </div>
          </div>
        </section>
      )}

      {/* Full Champions — earned permanent spot */}
      {fullChampions.length > 0 && (
        <section className="container mx-auto px-4 py-14 max-w-6xl">
          <h2 className="font-display text-3xl flex items-center gap-2"><Crown className="h-6 w-6 text-gold" /> Full Champions — 30 Days in the Top 3</h2>
          <p className="mt-2 text-sm text-muted-foreground">Earned a permanent spot on Lakou Music and a 90-day Industry membership.</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {fullChampions.map((s) => (
              <SnippetCard key={s.id} snippet={s} variant="kept" onPlay={handlePlay} isPlaying={playing?.id === s.id} weeklyRemaining={weeklyRemaining} walletBalance={walletBalance} onVoted={refreshStatus} onLastFreeVote={() => setPicksOpen(true)} backers={backers[s.id]} />
            ))}
          </div>
        </section>
      )}

      {/* Going for 30 — 14-29 day streak */}
      {goingFor30.length > 0 && (
        <section className="container mx-auto px-4 py-10 max-w-6xl">
          <h2 className="font-display text-3xl flex items-center gap-2"><Flame className="h-6 w-6 text-orange-400" /> Going for 30 — Halfway There</h2>
          <p className="mt-2 text-sm text-muted-foreground">14+ days holding a top-3 spot. Keep them voted in to crown them.</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {goingFor30.map((s) => (
              <SnippetCard key={s.id} snippet={s} onPlay={handlePlay} isPlaying={playing?.id === s.id} weeklyRemaining={weeklyRemaining} walletBalance={walletBalance} onVoted={refreshStatus} onLastFreeVote={() => setPicksOpen(true)} backers={backers[s.id]} />
            ))}
          </div>
        </section>
      )}

      {/* Building Streak — 1-13 days */}
      {buildingStreak.length > 0 && (
        <section className="container mx-auto px-4 py-10 max-w-6xl">
          <h2 className="font-display text-3xl">Building a Streak</h2>
          <p className="mt-2 text-sm text-muted-foreground">Just broke into the top 3. Your votes keep them climbing.</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {buildingStreak.map((s) => (
              <SnippetCard key={s.id} snippet={s} onPlay={handlePlay} isPlaying={playing?.id === s.id} weeklyRemaining={weeklyRemaining} walletBalance={walletBalance} onVoted={refreshStatus} onLastFreeVote={() => setPicksOpen(true)} backers={backers[s.id]} />
            ))}
          </div>
        </section>
      )}

      {/* Expiring soon */}
      {expiringSoon.length > 0 && (
        <section className="container mx-auto px-4 py-10 max-w-6xl">
          <h2 className="font-display text-2xl text-orange-400">Last Chance to Connect — Expiring This Week</h2>
          <div className="mt-5 grid gap-6 md:grid-cols-3">
            {expiringSoon.map((s) => (
              <SnippetCard key={s.id} snippet={s} variant="expiring" onPlay={handlePlay} isPlaying={playing?.id === s.id} weeklyRemaining={weeklyRemaining} walletBalance={walletBalance} onVoted={refreshStatus} onLastFreeVote={() => setPicksOpen(true)} backers={backers[s.id]} />
            ))}
          </div>
        </section>
      )}

      {/* New This Week */}
      <section className="container mx-auto px-4 py-14 max-w-6xl">
        <h2 className="font-display text-3xl">New This Week — Vote to Keep Them</h2>
        <p className="mt-2 text-sm text-muted-foreground">14 days to make their mark. Only the top performers survive.</p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Filter label="Genre" value={filter.genre} options={["All", "Kompa", "Rasin", "Rap Kreyòl", "Zouk", "Afro-Kompa", "Other"]} onChange={(v) => setFilter((f) => ({ ...f, genre: v }))} />
          <Filter label="Location" value={filter.location} options={["All", "Haiti", "Miami", "New York", "Montreal", "Other"]} onChange={(v) => setFilter((f) => ({ ...f, location: v }))} />
          <Filter label="Looking For" value={filter.lookingFor} options={["All", "Record Deal", "Producer", "Collab", "Booking", "Management", "Publishing Deal"]} onChange={(v) => setFilter((f) => ({ ...f, lookingFor: v }))} />
          <Filter label="Sort" value={filter.sort} options={[["score", "Highest Score"], ["votes", "Most Votes"], ["plays", "Most Played"], ["newest", "Newest"], ["expiring", "Expiring Soonest"]]} onChange={(v) => setFilter((f) => ({ ...f, sort: v }))} />
        </div>

        {fresh.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-10 text-center text-muted-foreground">
            No snippets match these filters yet. Be the first — submit yours from your dashboard.
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {fresh.map((s) => (
              <SnippetCard key={s.id} snippet={s} onPlay={handlePlay} isPlaying={playing?.id === s.id} weeklyRemaining={weeklyRemaining} walletBalance={walletBalance} onVoted={refreshStatus} onLastFreeVote={() => setPicksOpen(true)} backers={backers[s.id]} />
            ))}
          </div>
        )}
      </section>

      {/* Sticky audio bar */}
      <PlayerBar audioRef={audioRef} playing={playing} onClose={() => { audioRef.current?.pause(); setPlaying(null); }} />
      <WeeklyPicksModal open={picksOpen} onClose={() => setPicksOpen(false)} />
    </div>
  );
}


function Filter({ label, value, options, onChange }: { label: string; value: string; options: (string | [string, string])[]; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-xs">
      <span className="uppercase tracking-wider text-muted-foreground">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-full border border-border bg-background px-3 py-1.5 text-xs"
      >
        {options.map((o) => {
          const [v, l] = Array.isArray(o) ? o : [o, o];
          return <option key={v} value={v}>{l}</option>;
        })}
      </select>
    </label>
  );
}

function PlayerBar({ audioRef, playing, onClose }: { audioRef: React.MutableRefObject<HTMLAudioElement | null>; playing: DiscoverySnippet | null; onClose: () => void }) {
  const [time, setTime] = useState(0);
  const [hitCap, setHitCap] = useState(false);

  useEffect(() => {
    setHitCap(false);
    setTime(0);
  }, [playing?.id]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => {
      setTime(a.currentTime);
      if (a.currentTime >= 30) {
        a.pause();
        setHitCap(true);
      }
    };
    a.addEventListener("timeupdate", onTime);
    return () => a.removeEventListener("timeupdate", onTime);
  }, [audioRef.current, playing?.id]);

  return (
    <>
      <audio ref={audioRef} className="hidden" />
      {playing && (
        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-gold/30 bg-background/95 backdrop-blur-xl">
          <div className="container mx-auto flex items-center gap-4 px-4 py-3 max-w-6xl">
            {playing.photo_url && <img src={playing.photo_url} alt="" className="h-12 w-12 rounded-lg object-cover" />}
            <div className="flex-1 min-w-0">
              <div className="font-display text-sm truncate">{playing.artist_name}</div>
              <div className="text-xs text-muted-foreground truncate">{playing.track_title}</div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-background/60">
                <div className="h-full bg-gold transition-all" style={{ width: `${(time / 30) * 100}%` }} />
              </div>
            </div>
            {hitCap ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground hidden sm:inline">Want to connect with {playing.artist_name}?</span>
                <a
                  href={`mailto:contact@lakoumusic.com?subject=Lakou Music – Contact ${playing.artist_name}`}
                  className="rounded-full bg-gold px-3 py-1.5 font-bold text-gold-foreground"
                >
                  Contact Artist
                </a>
              </div>
            ) : (
              <Flame className="h-5 w-5 text-gold" />
            )}
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">×</button>
          </div>
        </div>
      )}
    </>
  );
}
