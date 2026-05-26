import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Sparkles, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

function thisMondayUTC(): string {
  const now = new Date();
  const dow = now.getUTCDay(); // 0=Sun..6=Sat
  const back = (dow + 6) % 7; // days since Monday
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - back));
  return monday.toISOString();
}

export function WeeklyDropBanner() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const since = thisMondayUTC();
      const { count: c } = await supabase
        .from("snippets")
        .select("id", { count: "exact", head: true })
        .in("status", ["approved", "kept"])
        .gte("approved_at", since);
      if (alive) setCount(c ?? 0);
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (count === null || count === 0) return null;

  return (
    <section className="container mx-auto px-4 pt-6">
      <Link
        to="/discovery"
        className="group relative flex flex-col md:flex-row items-start md:items-center justify-between gap-4 overflow-hidden rounded-2xl border border-gold/40 bg-gradient-to-r from-gold/10 via-card to-card px-5 md:px-8 py-5 hover:border-gold transition shadow-[0_0_40px_-20px_rgba(200,151,42,0.6)]"
      >
        <div aria-hidden className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative flex items-start gap-4">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gold">New Week — New Artists</div>
            <p className="mt-1 font-display text-lg md:text-xl leading-snug">
              <span className="text-gold tabular-nums">{count}</span> new {count === 1 ? "snippet" : "snippets"} just dropped.{" "}
              <span className="text-foreground/80">Who will make the cut?</span>
            </p>
          </div>
        </div>
        <span className="relative inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-xs font-bold text-gold-foreground group-hover:opacity-90">
          Discover Now <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
        </span>
      </Link>
    </section>
  );
}
