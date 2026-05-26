import { useEffect, useState } from "react";

function nextMonday(): Date {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0));
  const dow = d.getUTCDay(); // 0 Sun ... 1 Mon
  const daysAhead = (8 - dow) % 7 || 7;
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d;
}

export function WeeklyChallengeBanner({ totalThisWeek }: { totalThisWeek: number }) {
  const [target, setTarget] = useState(() => nextMonday());
  const [diff, setDiff] = useState(() => target.getTime() - Date.now());
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    const id = setInterval(() => {
      const ms = target.getTime() - Date.now();
      if (ms <= 0) {
        setFlash(true);
        setTimeout(() => setFlash(false), 4000);
        setTarget(nextMonday());
      } else {
        setDiff(ms);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [target]);

  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  const secs = Math.floor((diff % 60_000) / 1000);

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-gold/40 bg-gradient-to-br from-gold/15 via-background/40 to-background/0 p-6 md:p-8 ${flash ? "animate-pulse ring-2 ring-gold" : ""}`}>
      <div className="text-xs uppercase tracking-[0.3em] text-gold mb-2">The Weekly Challenge</div>
      <h2 className="font-display text-3xl md:text-5xl tracking-tight text-foreground">WEEKLY CHALLENGE</h2>
      <p className="mt-3 max-w-2xl text-foreground/75 text-sm md:text-base">
        Every Monday a new battle begins. Vote for your favorite artists. Only the top performers survive 14 days.
      </p>
      {flash ? (
        <div className="mt-5 rounded-xl bg-gold/20 border border-gold px-4 py-3 text-gold font-semibold">
          New Week — New Battle. Votes have reset. Who are you backing this week?
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap items-end gap-4">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">New challenge in</div>
            <div className="font-display text-2xl md:text-3xl tabular-nums text-gold">
              {days}d {String(hours).padStart(2, "0")}h {String(mins).padStart(2, "0")}m {String(secs).padStart(2, "0")}s
            </div>
          </div>
          <div className="ml-auto rounded-xl border border-gold/30 bg-background/40 px-4 py-3">
            <div className="text-2xl font-display text-gold tabular-nums">{totalThisWeek.toLocaleString()}</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">total votes cast this week</div>
          </div>
        </div>
      )}
    </div>
  );
}
