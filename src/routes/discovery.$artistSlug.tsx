import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Play, Pause, Heart, Share2, MapPin, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { getArtistBySlug, recordSnippetPlay, castSnippetVote, recordCampaignClick } from "@/lib/snippets.functions";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/discovery/$artistSlug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.artistSlug} — Discovery — Lakou Music` },
      { name: "description", content: "Listen to this 30-second snippet on Lakou Music Discovery." },
    ],
  }),
  loader: ({ params }) => getArtistBySlug({ data: { slug: params.artistSlug } }),
  component: ArtistPage,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground">{error.message}</p>
        <button onClick={() => { router.invalidate(); reset(); }} className="mt-4 text-gold underline">Retry</button>
      </div>
    );
  },
  notFoundComponent: () => (
    <div className="container mx-auto px-4 py-20 text-center">
      <h1 className="font-display text-3xl">Artist not found</h1>
      <Link to="/discovery" className="mt-4 inline-block text-gold underline">Back to Discovery</Link>
    </div>
  ),
});

function ArtistPage() {
  const { snippet } = Route.useLoaderData() as any;
  const { user } = useAuth();
  const playFn = useServerFn(recordSnippetPlay);
  const voteFn = useServerFn(castSnippetVote);
  const clickFn = useServerFn(recordCampaignClick);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [voted, setVoted] = useState(false);
  const [voteCount, setVoteCount] = useState(snippet?.vote_count ?? 0);
  const [showOverlay, setShowOverlay] = useState(false);

  useEffect(() => {
    if (!snippet) return;
    // Track campaign click if ?ref=campaign
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.get("ref") === "campaign") {
        clickFn({ data: { snippetId: snippet.id } }).catch(() => {});
      }
    }
  }, [snippet?.id]);

  if (!snippet) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl">Artist not found</h1>
        <Link to="/discovery" className="mt-4 inline-block text-gold underline">Back to Discovery</Link>
      </div>
    );
  }

  const togglePlay = async () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
      return;
    }
    a.currentTime = 0;
    try {
      await a.play();
      setPlaying(true);
      playFn({ data: { snippetId: snippet.id } }).catch(() => {});
    } catch {}
  };

  const onTimeUpdate = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.currentTime >= 30) {
      a.pause();
      setPlaying(false);
      a.currentTime = 0;
      // 3-second fade overlay
      setShowOverlay(true);
      setTimeout(() => setShowOverlay(false), 3000);
    }
  };

  const handleVote = async () => {
    if (!user) {
      toast.error("Sign in to vote");
      return;
    }
    if (voted) return;
    try {
      const res: any = await voteFn({ data: { snippetId: snippet.id } });
      if (res?.ok) {
        setVoted(true);
        setVoteCount((c: number) => c + 1);
        toast.success("Vote counted");
      } else {
        toast.error(res?.error?.replace(/_/g, " ") ?? "Could not vote");
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Could not vote");
    }
  };

  const share = async () => {
    const url = window.location.href.split("?")[0];
    try {
      if (navigator.share) await navigator.share({ title: snippet.track_title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied");
      }
    } catch {}
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-10 max-w-3xl">
        <Link to="/discovery" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-gold mb-6">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Discovery
        </Link>

        <div className="rounded-3xl border border-border bg-card overflow-hidden">
          <div className="relative aspect-[16/10] bg-gradient-to-br from-gold/30 to-background overflow-hidden">
            {snippet.photo_url && (
              <img src={snippet.photo_url} alt={snippet.artist_name} className="absolute inset-0 h-full w-full object-cover" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-transparent" />
            <button
              onClick={togglePlay}
              className="absolute inset-0 m-auto h-20 w-20 rounded-full bg-gold text-gold-foreground flex items-center justify-center shadow-2xl hover:scale-105 transition"
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? <Pause className="h-8 w-8" /> : <Play className="h-8 w-8 ml-1" />}
            </button>
            {showOverlay && (
              <div className="absolute inset-0 bg-background/70 flex items-center justify-center text-center px-6 animate-in fade-in duration-300">
                <div>
                  <div className="text-xs uppercase tracking-[0.25em] text-gold mb-3">Want to hear more?</div>
                  <div className="font-display text-2xl text-foreground">Contact the artist</div>
                  <p className="mt-2 text-sm text-muted-foreground">Available on Pro and Industry plans.</p>
                </div>
              </div>
            )}
          </div>

          <div className="p-6 md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-display text-3xl md:text-4xl">{snippet.track_title}</h1>
                <div className="mt-2 text-muted-foreground">{snippet.artist_name}</div>
                {snippet.location && (
                  <div className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" /> {snippet.location}
                  </div>
                )}
              </div>
              <button onClick={share} className="rounded-full border border-border p-2.5 hover:border-gold/40">
                <Share2 className="h-4 w-4" />
              </button>
            </div>

            {snippet.bio_line && <p className="mt-4 text-sm text-muted-foreground leading-relaxed">{snippet.bio_line}</p>}

            <div className="mt-5 flex flex-wrap gap-2">
              <span className="text-[11px] uppercase tracking-[0.2em] px-2.5 py-1 rounded-full border border-gold/40 text-gold">
                {snippet.genre}
              </span>
              {(snippet.mood_tags ?? []).map((m: string) => (
                <span key={m} className="text-[11px] px-2.5 py-1 rounded-full border border-border text-muted-foreground">{m}</span>
              ))}
              {(snippet.looking_for ?? []).map((m: string) => (
                <span key={m} className="text-[11px] px-2.5 py-1 rounded-full bg-gold/10 text-gold">{m}</span>
              ))}
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-border/60 p-4 text-center">
                <div className="text-xs text-muted-foreground">Plays</div>
                <div className="font-display text-2xl mt-1">{snippet.play_count ?? 0}</div>
              </div>
              <div className="rounded-xl border border-border/60 p-4 text-center">
                <div className="text-xs text-muted-foreground">Votes</div>
                <div className="font-display text-2xl mt-1 text-gold">{voteCount}</div>
              </div>
              <div className="rounded-xl border border-border/60 p-4 text-center">
                <div className="text-xs text-muted-foreground">Score</div>
                <div className="font-display text-2xl mt-1">{snippet.survival_score ?? 0}</div>
              </div>
            </div>

            <button
              onClick={handleVote}
              disabled={voted}
              className={`mt-6 w-full inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition ${
                voted ? "bg-gold/20 text-gold cursor-default" : "bg-gold text-gold-foreground hover:opacity-90"
              }`}
            >
              <Heart className={`h-4 w-4 ${voted ? "fill-current" : ""}`} />
              {voted ? "Voted" : "Vote for this artist"}
            </button>
          </div>
        </div>

        <audio ref={audioRef} src={snippet.mp3_url} onTimeUpdate={onTimeUpdate} onEnded={() => setPlaying(false)} preload="metadata" />
      </div>
    </div>
  );
}
