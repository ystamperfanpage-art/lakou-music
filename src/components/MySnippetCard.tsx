import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Music2, Clock, Play, Heart, Link2, RefreshCw, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { getMySnippet, resubmitSnippet } from "@/lib/snippets.functions";
import { SnippetSubmissionForm } from "@/components/SnippetSubmissionForm";
import { useAuth } from "@/lib/auth-context";

function timeLeft(iso: string | null) {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  return `${d}d ${h}h left`;
}

export function MySnippetCard() {
  const { user } = useAuth();
  const fetchMine = useServerFn(getMySnippet);
  const resubmit = useServerFn(resubmitSnippet);
  const [data, setData] = useState<Awaited<ReturnType<typeof getMySnippet>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [copied, setCopied] = useState(false);

  const reload = () =>
    fetchMine()
      .then((r) => setData(r))
      .finally(() => setLoading(false));

  useEffect(() => {
    if (user) reload();
  }, [user]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Loading your snippet…
      </div>
    );
  }

  const snippet = data?.snippet;

  if (!snippet || showForm) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Music2 className="h-5 w-5 text-gold" />
          <h2 className="font-display text-2xl">Submit Your Snippet</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-5">
          Upload a 15–30 second MP3. After admin approval, you have 14 days to survive on Discovery based on plays and votes.
        </p>
        <SnippetSubmissionForm onSubmitted={() => { setShowForm(false); reload(); }} />
      </div>
    );
  }

  const status = snippet.status as string;
  const score = snippet.survival_score ?? 0;
  const target = 100;
  const pct = Math.min(100, Math.round((score / target) * 100));

  const campaignLink =
    typeof window !== "undefined"
      ? `${window.location.origin}/discovery/${snippet.artist_slug}?ref=campaign`
      : `/discovery/${snippet.artist_slug}?ref=campaign`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(campaignLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      toast.success("Campaign link copied");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleResubmit = async () => {
    try {
      await resubmit({});
      toast.success("Resubmitted — pending admin review");
      reload();
    } catch (e: any) {
      toast.error(e?.message ?? "Could not resubmit");
    }
  };

  const left = timeLeft(snippet.expires_at);

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex items-center gap-2">
          <Music2 className="h-5 w-5 text-gold" />
          <h2 className="font-display text-2xl">My Snippet</h2>
        </div>
        <span
          className={`text-[11px] uppercase tracking-[0.2em] px-2.5 py-1 rounded-full border ${
            status === "approved"
              ? "border-emerald-500/40 text-emerald-400"
              : status === "kept"
              ? "border-gold/50 text-gold"
              : status === "pending"
              ? "border-amber-500/40 text-amber-400"
              : "border-rose-500/40 text-rose-400"
          }`}
        >
          {status}
        </span>
      </div>

      <div className="flex gap-4 items-center">
        {snippet.photo_url ? (
          <img src={snippet.photo_url} alt={snippet.artist_name} className="h-16 w-16 rounded-lg object-cover" />
        ) : (
          <div className="h-16 w-16 rounded-lg bg-gradient-to-br from-gold/40 to-gold/10" />
        )}
        <div className="min-w-0">
          <div className="font-display text-lg truncate">{snippet.track_title}</div>
          <div className="text-sm text-muted-foreground truncate">
            {snippet.artist_name} · {snippet.genre}
          </div>
        </div>
      </div>

      {(status === "approved" || status === "kept") && (
        <>
          <div className="grid grid-cols-3 gap-3 mt-5">
            <Stat icon={<Play className="h-4 w-4" />} label="Plays" value={snippet.play_count ?? 0} />
            <Stat icon={<Heart className="h-4 w-4" />} label="Votes" value={snippet.vote_count ?? 0} />
            <Stat icon={<Clock className="h-4 w-4" />} label="Status" value={left ?? "—"} />
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
              <span>Survival score</span>
              <span className="text-gold font-semibold">{score}</span>
            </div>
            <div className="h-2 rounded-full bg-background/60 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-gold/60 to-gold transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-gold/30 bg-gold/5 p-4">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-gold mb-2">
              <Link2 className="h-3.5 w-3.5" /> Your Campaign Link
            </div>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={campaignLink}
                className="flex-1 rounded-md border border-border bg-background/40 px-3 py-2 text-xs text-muted-foreground"
              />
              <button
                onClick={copyLink}
                className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-2 text-xs font-semibold text-gold hover:bg-gold/20"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-border/60 p-2.5">
                <div className="text-muted-foreground">Clicks</div>
                <div className="font-display text-lg text-foreground">{data?.campaignClicks ?? 0}</div>
              </div>
              <div className="rounded-lg border border-border/60 p-2.5">
                <div className="text-muted-foreground">Conversions</div>
                <div className="font-display text-lg text-gold">{data?.campaignConversions ?? 0}</div>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              to="/discovery/$artistSlug"
              params={{ artistSlug: snippet.artist_slug }}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-semibold hover:border-gold/40"
            >
              View public page
            </Link>
          </div>
        </>
      )}

      {status === "pending" && (
        <p className="mt-5 text-sm text-muted-foreground">
          Pending admin review. Once approved, your 14-day survival run begins automatically.
        </p>
      )}

      {(status === "rejected" || status === "expired") && (
        <div className="mt-5">
          <p className="text-sm text-muted-foreground mb-3">
            {status === "expired" ? "This snippet's run has ended." : "This snippet was not approved."}
          </p>
          <button
            onClick={handleResubmit}
            className="inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-gold-foreground hover:opacity-90"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Resubmit early
          </button>
        </div>
      )}

      <button
        onClick={() => setShowForm(true)}
        className="mt-4 text-xs text-muted-foreground hover:text-gold underline"
      >
        Replace with a new submission
      </button>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border/60 p-3 text-center">
      <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <span className="text-gold">{icon}</span> {label}
      </div>
      <div className="font-display text-lg mt-1">{value}</div>
    </div>
  );
}
