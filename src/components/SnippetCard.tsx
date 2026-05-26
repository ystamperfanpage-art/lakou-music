import { useEffect, useRef, useState } from "react";
import { Play, Pause, Flame, Crown, Lock, Share2, Copy, Instagram, Star, Users } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { castSnippetVote, setWeeklyBacking } from "@/lib/snippets.functions";
import { supabase } from "@/integrations/supabase/client";
import { BuyVotesModal } from "@/components/BuyVotesModal";


export type DiscoverySnippet = {
  id: string;
  artist_name: string;
  artist_slug: string;
  track_title: string;
  genre: string;
  mood_tags: string[];
  looking_for: string[];
  bio_line: string | null;
  mp3_url: string;
  photo_url: string | null;
  location: string | null;
  play_count: number;
  vote_count: number;
  survival_score: number;
  status: string;
  approved_at: string | null;
  expires_at: string | null;
  is_top_artist: boolean;
  consecutive_days_in_top3?: number;
  peaked_top3?: boolean;
};

const SURVIVAL_TARGET = 50; // plays threshold for survival

function daysLeft(expiresAt: string | null): { days: number; hours: number; total: number } | null {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return { days: 0, hours: 0, total: 0 };
  return {
    days: Math.floor(ms / (1000 * 60 * 60 * 24)),
    hours: Math.floor((ms / (1000 * 60 * 60)) % 24),
    total: ms,
  };
}

function Countdown({ expiresAt }: { expiresAt: string | null }) {
  const d = daysLeft(expiresAt);
  if (!d || !expiresAt) return null;
  const totalDays = d.days;
  if (totalDays > 7) return null;
  if (totalDays >= 4) return <span className="text-xs text-muted-foreground">{totalDays} days left</span>;
  if (d.total > 24 * 60 * 60 * 1000) return <span className="text-xs text-orange-400">Expires soon</span>;
  return (
    <span className="flex items-center gap-1 text-xs text-red-400">
      <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" /> Last day
    </span>
  );
}

type Props = {
  snippet: DiscoverySnippet;
  variant?: "feature" | "default" | "kept" | "expiring";
  rank?: number;
  onPlay: (s: DiscoverySnippet) => void;
  isPlaying?: boolean;
  alreadyVoted?: boolean;
  highlight?: boolean;
  weeklyRemaining?: number;
  walletBalance?: number;
  backers?: string[];
  onVoted?: () => void;
  onLastFreeVote?: () => void;
};


export function SnippetCard({ snippet, variant = "default", rank, onPlay, isPlaying, alreadyVoted, highlight, weeklyRemaining, walletBalance, backers, onVoted, onLastFreeVote }: Props) {
  const { user, plan } = useAuth();
  const vote = useServerFn(castSnippetVote);
  const backFn = useServerFn(setWeeklyBacking);
  const [voteCount, setVoteCount] = useState(snippet.vote_count);
  const [playCount, setPlayCount] = useState(snippet.play_count);
  const [voted, setVoted] = useState(false);
  const [voting, setVoting] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [buyOpen, setBuyOpen] = useState(false);
  const [pulse, setPulse] = useState(false);
  const navigate = useNavigate();
  const prevPlayRef = useRef(snippet.play_count);

  useEffect(() => setVoteCount(snippet.vote_count), [snippet.vote_count]);
  useEffect(() => setPlayCount(snippet.play_count), [snippet.play_count]);

  // Realtime subscription for live play_count + vote_count updates on this snippet
  useEffect(() => {
    const channel = supabase
      .channel(`snippet-${snippet.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "snippets", filter: `id=eq.${snippet.id}` },
        (payload) => {
          const next: any = payload.new;
          if (typeof next.play_count === "number") setPlayCount(next.play_count);
          if (typeof next.vote_count === "number") setVoteCount(next.vote_count);
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [snippet.id]);

  // Pulse animation when play count ticks up
  useEffect(() => {
    if (playCount > prevPlayRef.current) {
      setPulse(true);
      const t = setTimeout(() => setPulse(false), 700);
      prevPlayRef.current = playCount;
      return () => clearTimeout(t);
    }
    prevPlayRef.current = playCount;
  }, [playCount]);

  const totalAvailable = (weeklyRemaining ?? 0) + (walletBalance ?? 0);
  const needsPurchase = !!user && totalAvailable <= 0;

  const handleVote = async () => {
    if (!user) {
      toast.error("Sign in to vote", {
        action: { label: "Sign in", onClick: () => navigate({ to: "/login" }) },
      });
      return;
    }
    if (needsPurchase) {
      setBuyOpen(true);
      return;
    }
    setVoting(true);
    try {
      const res = await vote({ data: { snippetId: snippet.id } });
      if (!res.ok) {
        if (res.error === "need_purchase") {
          setBuyOpen(true);
          return;
        }
        toast.error(res.error || "Vote failed");
        return;
      }
      setVoteCount(res.new_vote_count!);
      setVoted(true);
      const remainingMsg = typeof res.weekly_remaining === "number" ? `${res.weekly_remaining} weekly votes left.` : "";
      toast.success(
        res.used_paid
          ? `Vote cast for ${snippet.artist_name}. Used 1 from wallet.`
          : `Vote cast for ${snippet.artist_name}. ${remainingMsg}`,
      );
      onVoted?.();
      // Fire celebration when the user just consumed their LAST free vote of the week
      if (!res.used_paid && res.weekly_remaining === 0) {
        onLastFreeVote?.();
      } else {
        setShareOpen(true);
      }
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setVoting(false);
    }
  };

  const handleBack = async () => {
    if (!user) {
      toast.error("Sign in to back artists");
      return;
    }
    const name = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "A member";
    try {
      const r = await backFn({ data: { snippetId: snippet.id, backerName: name } });
      if (!r.ok) throw new Error(r.error || "Could not save");
      toast.success(`You're backing ${snippet.artist_name} this week!`);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handlePlayClick = () => {
    onPlay(snippet);
    setPlayCount((c) => c + 1);
  };

  // Mark used to silence unused-warning
  void alreadyVoted;


  const survivalPct = Math.min(100, (playCount / SURVIVAL_TARGET) * 100);
  const playsNeeded = Math.max(0, SURVIVAL_TARGET - playCount);
  const thresholdReached = playCount >= SURVIVAL_TARGET;
  const cardBorder =
    variant === "feature"
      ? "border-gold shadow-[0_0_30px_-10px_rgba(200,151,42,0.5)]"
      : variant === "expiring"
      ? "border-orange-500/60 shadow-[0_0_20px_-10px_rgba(249,115,22,0.4)]"
      : highlight
      ? "border-gold"
      : "border-border hover:border-gold/40";

  return (
    <div className={`group relative overflow-hidden rounded-2xl border bg-card transition ${cardBorder}`}>
      {snippet.status === "permanent" ? (
        <div className="absolute left-3 top-3 z-10 flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gold-foreground shadow-gold">
          <Crown className="h-3 w-3" /> Full Champion
        </div>
      ) : snippet.is_top_artist && (
        <div className="absolute left-3 top-3 z-10 flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gold-foreground">
          <Crown className="h-3 w-3" /> Top Artist
        </div>
      )}
      {rank && (
        <div className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-background/70 font-display text-xl text-gold">
          {rank === 1 ? <Crown className="h-5 w-5" /> : rank}
        </div>
      )}
      {(snippet.consecutive_days_in_top3 ?? 0) >= 14 && !rank && snippet.status !== "permanent" && (
        <div className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gold-foreground">
          <Flame className="h-3 w-3" /> {snippet.consecutive_days_in_top3} Days Strong
        </div>
      )}
      {(snippet.consecutive_days_in_top3 ?? 0) > 0 && (snippet.consecutive_days_in_top3 ?? 0) < 14 && !rank && (
        <div className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-full bg-background/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gold">
          <Flame className="h-3 w-3" /> Day {snippet.consecutive_days_in_top3}/30
        </div>
      )}

      {/* Photo */}
      <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-gold/20 to-background">
        {snippet.photo_url ? (
          <img src={snippet.photo_url} alt={snippet.artist_name} className="h-full w-full object-cover transition group-hover:scale-105" />
        ) : (
          <div className="flex h-full items-center justify-center font-display text-6xl text-gold/40">
            {snippet.artist_name[0]}
          </div>
        )}
        <button
          onClick={handlePlayClick}
          className="absolute inset-0 flex items-center justify-center bg-background/0 transition hover:bg-background/30"
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold text-gold-foreground shadow-lg opacity-90 group-hover:scale-110 transition">
            {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="ml-1 h-6 w-6" />}
          </span>
        </button>
        <div className="absolute bottom-2 right-2"><Countdown expiresAt={snippet.expires_at} /></div>
      </div>

      <div className="p-4 space-y-3">
        <div>
          <a href={`/discovery/${snippet.artist_slug}`} className="font-display text-lg leading-tight hover:text-gold">
            {snippet.artist_name}
          </a>
          <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-full border border-gold/30 px-2 py-0.5 text-gold">{snippet.genre}</span>
            {snippet.location && <span>· {snippet.location}</span>}
          </div>
          <div className="mt-1 text-sm text-foreground/80">{snippet.track_title}</div>
        </div>

        {snippet.bio_line && <p className="text-xs text-muted-foreground leading-relaxed">{snippet.bio_line}</p>}

        {snippet.mood_tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {snippet.mood_tags.slice(0, 4).map((m) => (
              <span key={m} className="rounded-full bg-background/60 px-2 py-0.5 text-[10px] text-muted-foreground">{m}</span>
            ))}
          </div>
        )}

        {snippet.looking_for.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {snippet.looking_for.map((l) => (
              <span key={l} className="rounded-full border border-gold/30 bg-gold/5 px-2 py-0.5 text-[10px] text-gold">
                {l}
              </span>
            ))}
          </div>
        )}

        {/* Survival progress */}
        <div>
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
            <span>Survival Progress</span>
            <span className={thresholdReached ? "text-gold font-bold" : "text-gold"}>
              {Math.min(playCount, SURVIVAL_TARGET)}/{SURVIVAL_TARGET} plays
            </span>
          </div>
          <div className={`h-2 w-full overflow-hidden rounded-full bg-background/60 ${thresholdReached ? "ring-1 ring-gold/60 shadow-[0_0_12px_-2px_rgba(200,151,42,0.6)]" : ""}`}>
            <div
              className={`h-full transition-all duration-700 ${thresholdReached ? "bg-gradient-to-r from-gold via-gold to-gold/80" : "bg-gold/50"}`}
              style={{ width: `${survivalPct}%` }}
            />
        </div>

        {/* Streak progress (toward 30-day Full Champion) */}
        {(snippet.consecutive_days_in_top3 ?? 0) > 0 && (
          <div>
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
              <span className="flex items-center gap-1"><Flame className="h-3 w-3 text-orange-400" /> Top-3 Streak</span>
              <span className="text-orange-300">{snippet.consecutive_days_in_top3}/30 days</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-background/60">
              <div
                className="h-full bg-gradient-to-r from-orange-500 via-gold to-gold transition-all duration-700"
                style={{ width: `${Math.min(100, ((snippet.consecutive_days_in_top3 ?? 0) / 30) * 100)}%` }}
              />
            </div>
          </div>
        )}
          {!thresholdReached ? (
            <p className="mt-1 text-[10px] text-muted-foreground">{playsNeeded} plays needed to survive</p>
          ) : (
            <p className="mt-1 text-[10px] font-semibold text-gold">Survival threshold reached — now competing for top spot.</p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className={`text-xs tabular-nums transition-all ${pulse ? "text-gold scale-110" : "text-muted-foreground"}`}>
            <span className="inline-flex items-center gap-1">
              <span className={`h-1.5 w-1.5 rounded-full ${pulse ? "bg-gold animate-ping" : "bg-gold/40"}`} />
              {playCount.toLocaleString()} plays
            </span>
          </div>
          {needsPurchase ? (
            <button
              onClick={() => setBuyOpen(true)}
              disabled={voting}
              className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3.5 py-1.5 text-xs font-bold text-gold-foreground hover:opacity-90 disabled:opacity-50"
            >
              <Flame className="h-3.5 w-3.5" /> <span className="tabular-nums">{voteCount}</span> · +Vote $1
            </button>
          ) : (
            <button
              onClick={handleVote}
              disabled={voting}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                voted ? "bg-gold text-gold-foreground" : "border border-gold/50 text-gold hover:bg-gold/10"
              } disabled:opacity-50`}
            >
              <Flame className="h-3.5 w-3.5" /> <span className="tabular-nums">{voteCount}</span> {voted ? "voted" : "vote"}
            </button>
          )}

        </div>

        {/* Backed by (top 3 most recent backers this week) */}
        {backers && backers.length > 0 && (
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground border-t border-border/50 pt-2">
            <Users className="h-3 w-3 text-gold/70" />
            <span className="truncate">
              Backed by <span className="text-gold/90 font-medium">{backers.join(", ")}</span>
            </span>
          </div>
        )}

        {/* "This week I'm backing" action */}
        {user && (
          <button
            onClick={handleBack}
            className="flex w-full items-center justify-center gap-1.5 rounded-full border border-gold/30 px-3 py-1.5 text-[11px] font-medium text-gold/80 hover:bg-gold/10 hover:text-gold transition"
          >
            <Star className="h-3 w-3" /> Back this artist this week
          </button>
        )}

        {(variant === "kept" || variant === "expiring") && (
          <ContactArtistButton snippet={snippet} canContact={plan === "pro" || plan === "industry"} />
        )}
      </div>

      {shareOpen && (
        <SharePrompt snippet={snippet} onClose={() => setShareOpen(false)} />
      )}
      <BuyVotesModal
        open={buyOpen}
        onClose={() => setBuyOpen(false)}
        artistName={snippet.artist_name}
        onComplete={() => { setBuyOpen(false); onVoted?.(); }}
      />

    </div>
  );
}

function ContactArtistButton({ snippet, canContact }: { snippet: DiscoverySnippet; canContact: boolean }) {
  if (!canContact) {
    return (
      <a
        href="/pricing"
        className="flex items-center justify-center gap-2 rounded-full border border-border bg-background/40 px-3 py-2 text-xs text-muted-foreground hover:border-gold/40"
      >
        <Lock className="h-3 w-3" /> Pro/Industry to contact
      </a>
    );
  }
  return (
    <a
      href={`mailto:contact@lakoumusic.com?subject=Lakou Music – Contact ${snippet.artist_name}`}
      className="flex items-center justify-center rounded-full bg-gold px-3 py-2 text-xs font-bold text-gold-foreground hover:opacity-90"
    >
      Contact Artist
    </a>
  );
}

function SharePrompt({ snippet, onClose }: { snippet: DiscoverySnippet; onClose: () => void }) {
  const url = `https://lakoumusic.com/discovery/${snippet.artist_slug}`;
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/85 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xs space-y-3 text-center">
        <button onClick={onClose} className="absolute right-3 top-3 text-muted-foreground hover:text-foreground">×</button>
        <Share2 className="mx-auto h-6 w-6 text-gold" />
        <p className="text-sm">You voted for <span className="text-gold font-semibold">{snippet.artist_name}</span>. Help them survive — share their snippet.</p>
        <div className="flex gap-2">
          <a
            href={`https://www.instagram.com/`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-full border border-gold/40 px-3 py-2 text-xs font-semibold text-gold hover:bg-gold/10"
          >
            <Instagram className="h-3 w-3" /> Instagram
          </a>
          <button
            onClick={() => {
              navigator.clipboard.writeText(url);
              toast.success("Link copied");
            }}
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-gold px-3 py-2 text-xs font-bold text-gold-foreground"
          >
            <Copy className="h-3 w-3" /> Copy Link
          </button>
        </div>
      </div>
    </div>
  );
}
