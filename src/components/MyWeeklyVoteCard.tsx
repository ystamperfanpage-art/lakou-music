import { useState } from "react";
import { Flame } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { BuyVotesModal } from "@/components/BuyVotesModal";

export type VoteStatus = {
  plan: "free" | "pro" | "industry";
  limit: number;
  used: number;
  remaining: number;
  wallet: number;
  paidThisWeek: number;
  spentCentsThisWeek: number;
};

export function MyWeeklyVoteCard({
  status,
  onPurchaseComplete,
}: {
  status: VoteStatus | null;
  onPurchaseComplete?: () => void;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  if (!user) {
    return (
      <div className="rounded-2xl border border-border bg-card/80 backdrop-blur p-5 flex items-center justify-between gap-4">
        <div>
          <div className="font-display text-lg">Sign in to vote in this week's challenge</div>
          <div className="text-xs text-muted-foreground mt-1">Free members get 3 votes per week.</div>
        </div>
        <a href="/login" className="rounded-full bg-gold px-4 py-2 text-sm font-bold text-gold-foreground hover:opacity-90">
          Login to Vote
        </a>
      </div>
    );
  }

  if (!status) {
    return <div className="rounded-2xl border border-border bg-card/80 backdrop-blur p-5 text-sm text-muted-foreground">Loading your votes…</div>;
  }

  const { plan, limit, remaining, used, wallet } = status;
  const empty = remaining === 0 && wallet === 0;

  return (
    <>
      <div className="rounded-2xl border border-gold/20 bg-card/80 backdrop-blur p-5">
        {empty ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-display text-xl">You have used all your weekly votes</div>
              <div className="text-xs text-muted-foreground mt-1">Votes reset Monday at midnight.</div>
            </div>
            <button
              onClick={() => setOpen(true)}
              className="rounded-full bg-gold px-5 py-2.5 text-sm font-bold text-gold-foreground hover:opacity-90 shadow-[0_0_20px_-6px_rgba(200,151,42,0.6)]"
            >
              Buy Extra Votes — $1 each
            </button>
          </div>
        ) : plan === "free" ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-2xl">
                {[0, 1, 2].map((i) => (
                  <Flame
                    key={i}
                    className={`h-7 w-7 ${i < remaining ? "text-gold drop-shadow-[0_0_8px_rgba(200,151,42,0.7)]" : "text-muted-foreground/40"}`}
                    fill={i < remaining ? "currentColor" : "none"}
                  />
                ))}
              </div>
              <div className="mt-2 text-sm">
                You have <span className="text-gold font-bold">{remaining} of {limit}</span> weekly votes remaining
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                Votes reset Monday. Need more? $1 per extra vote.
                {wallet > 0 && <> · Wallet: <span className="text-gold">{wallet}</span></>}
              </div>
            </div>
            <button
              onClick={() => setOpen(true)}
              className="rounded-full border border-gold/40 px-4 py-2 text-xs text-gold hover:bg-gold/10"
            >
              Buy more
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex-1 min-w-[260px]">
              <div className="text-sm mb-2">
                <span className="text-gold font-bold tabular-nums">{remaining} of {limit}</span> weekly votes remaining
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-background/60">
                <div
                  className="h-full bg-gradient-to-r from-gold/60 to-gold transition-all"
                  style={{ width: `${Math.min(100, (used / Math.max(1, limit)) * 100)}%` }}
                />
              </div>
              <div className="text-[11px] text-muted-foreground mt-1.5">
                Votes reset Monday. Need more? $1 per extra vote.
                {wallet > 0 && <> · Wallet: <span className="text-gold">{wallet}</span></>}
              </div>
            </div>
            <button
              onClick={() => setOpen(true)}
              className="rounded-full border border-gold/40 px-4 py-2 text-xs text-gold hover:bg-gold/10"
            >
              Buy more
            </button>
          </div>
        )}
      </div>

      <BuyVotesModal
        open={open}
        onClose={() => setOpen(false)}
        onComplete={() => {
          setOpen(false);
          onPurchaseComplete?.();
        }}
      />
    </>
  );
}
