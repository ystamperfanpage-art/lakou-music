import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Wallet, Plus } from "lucide-react";
import { getMyVoteStatus } from "@/lib/snippets.functions";
import { useAuth } from "@/lib/auth-context";
import { BuyVotesModal } from "@/components/BuyVotesModal";

export function MyVotesCard() {
  const { user } = useAuth();
  const fetchStatus = useServerFn(getMyVoteStatus);
  const [s, setS] = useState<Awaited<ReturnType<typeof getMyVoteStatus>> | null>(null);
  const [buyOpen, setBuyOpen] = useState(false);

  const reload = () => {
    if (user) fetchStatus().then(setS).catch(() => {});
  };
  useEffect(() => { reload(); }, [user]);

  const used = s?.used ?? 0;
  const limit = s?.limit ?? 3;
  const remaining = s?.remaining ?? limit;
  const wallet = s?.wallet ?? 0;
  const paidThisWeek = s?.paidThisWeek ?? 0;
  const spentDollars = ((s?.spentCentsThisWeek ?? 0) / 100).toFixed(2);
  const pct = Math.min(100, Math.round((used / Math.max(1, limit)) * 100));

  return (
    <>
      <div className="rounded-2xl border border-gold/20 bg-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Wallet className="h-5 w-5 text-gold" />
          <h2 className="font-display text-2xl">Vote Wallet</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          You're on the <span className="text-gold font-semibold capitalize">{s?.plan ?? "free"}</span> plan ·{" "}
          <span className="text-foreground font-semibold">{limit} weekly votes</span>. Resets Monday.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="rounded-xl border border-border/60 p-4">
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Weekly remaining</div>
            <div className="mt-1 font-display text-3xl text-gold">{remaining}</div>
            <div className="mt-2 h-1.5 rounded-full bg-background/60 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-gold/60 to-gold" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="rounded-xl border border-border/60 p-4">
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Wallet balance</div>
            <div className="mt-1 font-display text-3xl text-gold">{wallet}</div>
            <div className="mt-2 text-[11px] text-muted-foreground">Paid votes carry over</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center mb-5">
          <div className="rounded-lg bg-background/40 p-2">
            <div className="text-[10px] uppercase text-muted-foreground">Cast this week</div>
            <div className="text-sm font-bold tabular-nums">{used + paidThisWeek}</div>
          </div>
          <div className="rounded-lg bg-background/40 p-2">
            <div className="text-[10px] uppercase text-muted-foreground">Paid this week</div>
            <div className="text-sm font-bold tabular-nums">{paidThisWeek}</div>
          </div>
          <div className="rounded-lg bg-background/40 p-2">
            <div className="text-[10px] uppercase text-muted-foreground">Spent this week</div>
            <div className="text-sm font-bold tabular-nums">${spentDollars}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setBuyOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-bold text-gold-foreground hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" /> Buy More Votes
          </button>
          <Link
            to="/discovery"
            className="inline-flex items-center rounded-full border border-gold/40 px-4 py-2 text-xs font-semibold text-gold hover:bg-gold/10"
          >
            Go to Weekly Challenge
          </Link>
        </div>
      </div>

      <BuyVotesModal
        open={buyOpen}
        onClose={() => setBuyOpen(false)}
        onComplete={() => {
          setBuyOpen(false);
          reload();
        }}
      />
    </>
  );
}
