import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BarChart3, Sparkles, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { generateWeeklyPoll } from "@/lib/lakou-ai.functions";
import { toast } from "sonner";

type Poll = { id: string; question: string; options: string[]; week_start: string };

export function WeeklyPollSection() {
  const { user } = useAuth();
  const [poll, setPoll] = useState<Poll | null>(null);
  const [counts, setCounts] = useState<number[]>([]);
  const [myChoice, setMyChoice] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const generate = useServerFn(generateWeeklyPoll);

  async function load() {
    setLoading(true);
    let { data: p } = await supabase
      .from("polls")
      .select("id, question, options, week_start")
      .eq("status", "active")
      .order("week_start", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!p) {
      try {
        await generate({});
        const r = await supabase
          .from("polls")
          .select("id, question, options, week_start")
          .order("week_start", { ascending: false })
          .limit(1)
          .maybeSingle();
        p = r.data;
      } catch (e) {
        console.error("[poll] generate failed", e);
      }
    }

    if (!p) {
      setLoading(false);
      return;
    }
    const opts = Array.isArray(p.options) ? (p.options as string[]) : [];
    setPoll({ ...p, options: opts });

    const { data: votes } = await supabase
      .from("poll_votes")
      .select("option_index")
      .eq("poll_id", p.id);
    const tally = new Array(opts.length).fill(0);
    (votes ?? []).forEach((v: any) => {
      if (typeof v.option_index === "number" && v.option_index < tally.length) tally[v.option_index]++;
    });
    setCounts(tally);
    if (user) {
      const { data: mine } = await supabase
        .from("poll_votes")
        .select("option_index")
        .eq("poll_id", p.id)
        .eq("user_id", user.id)
        .maybeSingle();
      setMyChoice(mine ? (mine as any).option_index : null);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function vote(idx: number) {
    if (!user) {
      toast.error("Sign in to vote", { description: "Create a free account to join the poll." });
      return;
    }
    if (myChoice !== null || !poll || voting) return;
    setVoting(true);
    const { error } = await supabase
      .from("poll_votes")
      .insert({ poll_id: poll.id, user_id: user.id, option_index: idx });
    setVoting(false);
    if (error) {
      toast.error("Couldn't record vote", { description: error.message });
      return;
    }
    setMyChoice(idx);
    setCounts((c) => c.map((n, i) => (i === idx ? n + 1 : n)));
    toast.success("Vote counted 🎉");
  }

  if (loading) {
    return (
      <section className="container mx-auto px-4 py-12">
        <div className="rounded-2xl border border-border bg-card/60 p-8 animate-pulse h-48" />
      </section>
    );
  }
  if (!poll) return null;

  const total = counts.reduce((a, b) => a + b, 0);
  const voted = myChoice !== null;

  return (
    <section className="container mx-auto px-4 py-12">
      <div className="relative overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-card via-card to-gold/5 p-6 md:p-10">
        <div aria-hidden className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
            <Sparkles className="h-3 w-3" /> Lakou AI · Weekly Poll
          </span>
          <h2 className="mt-4 font-display text-2xl md:text-4xl font-bold leading-tight">{poll.question}</h2>

          <div className="mt-6 space-y-2">
            {poll.options.map((opt, i) => {
              const n = counts[i] || 0;
              const pct = total > 0 ? Math.round((n / total) * 100) : 0;
              const isMine = myChoice === i;
              return (
                <button
                  key={i}
                  onClick={() => vote(i)}
                  disabled={voted || voting}
                  className={`relative w-full overflow-hidden text-left rounded-xl border px-4 py-3 transition ${
                    isMine ? "border-gold bg-gold/10" : "border-border bg-background/40 hover:border-gold/40"
                  } ${voted ? "cursor-default" : "cursor-pointer"}`}
                >
                  {voted && (
                    <div
                      aria-hidden
                      className="absolute inset-y-0 left-0 bg-gold/15 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  )}
                  <div className="relative flex items-center justify-between gap-3">
                    <span className="font-medium text-sm flex items-center gap-2">
                      {isMine && <Check className="h-4 w-4 text-gold" />}
                      {opt}
                    </span>
                    {voted && (
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {pct}% · {n}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <BarChart3 className="h-3.5 w-3.5" />
            {total} {total === 1 ? "vote" : "votes"} so far
            {!user && <span>· Sign in to vote</span>}
          </div>
        </div>
      </div>
    </section>
  );
}
