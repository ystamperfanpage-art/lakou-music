import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Share2, Download, X, Flame } from "lucide-react";
import { toast } from "sonner";
import { getMyWeeklyPicks } from "@/lib/snippets.functions";

type Pick = {
  snippet_id: string;
  artist_name: string;
  track_title: string;
  genre: string;
  vote_count_for_user: number;
};

type Props = {
  open: boolean;
  onClose: () => void;
};

// Renders a 1080x1920 Instagram Story card with the user's weekly picks.
async function renderShareCard(picks: Pick[]): Promise<Blob | null> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Background — deep black with gold radial glow
  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(0, 0, W, H);
  const grad = ctx.createRadialGradient(W / 2, H * 0.35, 0, W / 2, H * 0.35, W);
  grad.addColorStop(0, "rgba(200,151,42,0.28)");
  grad.addColorStop(1, "rgba(10,10,10,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Top hairline
  ctx.fillStyle = "#c8972a";
  ctx.fillRect(80, 140, W - 160, 2);

  // Brand mark
  ctx.fillStyle = "#c8972a";
  ctx.font = "600 30px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("LAKOU MUSIC", 80, 110);
  ctx.textAlign = "right";
  ctx.fillStyle = "#888";
  ctx.font = "400 26px 'Inter', system-ui, sans-serif";
  ctx.fillText("THE WEEKLY CHALLENGE", W - 80, 110);

  // Title
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.font = "700 78px 'Georgia', serif";
  ctx.fillText("My Weekly Picks", 80, 280);
  ctx.fillStyle = "#c8972a";
  ctx.font = "italic 700 78px 'Georgia', serif";
  ctx.fillText("on Lakou Music", 80, 380);

  ctx.fillStyle = "#bbbbbb";
  ctx.font = "400 32px 'Inter', system-ui, sans-serif";
  ctx.fillText("The artists I'm backing this week", 80, 450);

  // Picks list
  const startY = 580;
  const rowH = 150;
  const maxRows = Math.min(picks.length, 7);
  for (let i = 0; i < maxRows; i++) {
    const p = picks[i];
    const y = startY + i * rowH;

    // Number circle
    ctx.fillStyle = "#c8972a";
    ctx.beginPath();
    ctx.arc(130, y, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0a0a0a";
    ctx.font = "700 38px 'Inter', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), 130, y + 2);

    // Artist name
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 46px 'Inter', system-ui, sans-serif";
    const artist = p.artist_name.length > 26 ? p.artist_name.slice(0, 25) + "…" : p.artist_name;
    ctx.fillText(artist, 200, y + 10);

    // Genre / track
    ctx.fillStyle = "#c8972a";
    ctx.font = "500 28px 'Inter', system-ui, sans-serif";
    const sub = `${p.genre} · ${p.track_title}`;
    const subTrim = sub.length > 42 ? sub.slice(0, 41) + "…" : sub;
    ctx.fillText(subTrim, 200, y + 50);
  }

  if (picks.length > maxRows) {
    ctx.fillStyle = "#888";
    ctx.font = "400 28px 'Inter', system-ui, sans-serif";
    ctx.fillText(`+ ${picks.length - maxRows} more`, 200, startY + maxRows * rowH);
  }

  // Bottom CTA
  ctx.fillStyle = "#c8972a";
  ctx.fillRect(80, H - 280, W - 160, 2);

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 44px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Vote for your favorite", W / 2, H - 190);
  ctx.fillStyle = "#c8972a";
  ctx.fillText("Haitian artists", W / 2, H - 130);
  ctx.fillStyle = "#bbbbbb";
  ctx.font = "500 36px 'Inter', system-ui, sans-serif";
  ctx.fillText("lakoumusic.com", W / 2, H - 70);

  return new Promise((res) => canvas.toBlob((b) => res(b), "image/png", 0.95));
}

export function WeeklyPicksModal({ open, onClose }: Props) {
  const fetchPicks = useServerFn(getMyWeeklyPicks);
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const blobRef = useRef<Blob | null>(null);

  useEffect(() => {
    if (!open) return;
    setPicks(null);
    setPreviewUrl(null);
    blobRef.current = null;
    fetchPicks().then(setPicks).catch(() => setPicks([]));
  }, [open, fetchPicks]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleShare = async () => {
    if (!picks || picks.length === 0) return;
    setBusy(true);
    try {
      const blob = await renderShareCard(picks);
      if (!blob) throw new Error("Could not render image");
      blobRef.current = blob;
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);

      const file = new File([blob], "lakou-weekly-picks.png", { type: "image/png" });
      const nav: any = navigator;
      if (nav.canShare && nav.canShare({ files: [file] })) {
        try {
          await nav.share({
            files: [file],
            title: "My Weekly Picks on Lakou Music",
            text: "Vote for your favorite Haitian artists — lakoumusic.com",
          });
          toast.success("Shared!");
          return;
        } catch {
          // user cancelled or share unavailable — fall through to download
        }
      }
      // Fallback: download
      const a = document.createElement("a");
      a.href = url;
      a.download = "lakou-weekly-picks.png";
      a.click();
      toast.success("Image saved — share it to your Instagram Story.");
    } catch (e: any) {
      toast.error(e?.message ?? "Could not generate image");
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/90 backdrop-blur-md p-4 overflow-y-auto">
      <button
        onClick={onClose}
        className="absolute right-5 top-5 text-foreground/70 hover:text-foreground"
        aria-label="Close"
      >
        <X className="h-7 w-7" />
      </button>

      <div className="relative w-full max-w-lg text-center py-12">
        <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-1.5 text-[10px] uppercase tracking-[0.25em] text-gold">
          <Flame className="h-3 w-3" /> Weekly Challenge
        </div>
        <h2 className="mt-6 font-display text-4xl md:text-5xl text-gold leading-tight">
          You have used all your weekly votes
        </h2>
        <p className="mt-3 text-foreground/70">
          You backed these artists this week:
        </p>

        <div className="mt-6 space-y-2 text-left max-h-[40vh] overflow-y-auto pr-1">
          {picks === null ? (
            <div className="text-center text-foreground/60 py-8">Loading your picks…</div>
          ) : picks.length === 0 ? (
            <div className="text-center text-foreground/60 py-8">No picks recorded.</div>
          ) : (
            picks.map((p, i) => (
              <div
                key={p.snippet_id}
                className="flex items-center gap-3 rounded-lg border border-white/10 bg-background/5 px-4 py-3"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-gold-foreground text-xs font-bold">
                  {i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-foreground truncate">{p.artist_name}</div>
                  <div className="text-xs text-gold/80 truncate">{p.genre} · {p.track_title}</div>
                </div>
                {p.vote_count_for_user > 1 && (
                  <span className="text-xs text-foreground/50">×{p.vote_count_for_user}</span>
                )}
              </div>
            ))
          )}
        </div>

        {previewUrl && (
          <div className="mt-6 flex justify-center">
            <img
              src={previewUrl}
              alt="Your shareable picks card"
              className="max-h-72 rounded-lg border border-gold/30"
            />
          </div>
        )}

        <button
          onClick={handleShare}
          disabled={busy || !picks || picks.length === 0}
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 text-sm font-bold text-gold-foreground hover:opacity-90 disabled:opacity-50"
        >
          {previewUrl ? <Download className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
          {busy ? "Generating…" : "Share My Picks This Week"}
        </button>
        <p className="mt-4 text-xs text-foreground/50">
          Designed for Instagram Stories. Buy extra votes to keep backing your favorites.
        </p>
      </div>
    </div>
  );
}
