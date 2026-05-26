import { useEffect, useState } from "react";
import { Crown } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { getLastWeekWinner } from "@/lib/snippets.functions";

export function LastWeekWinnerCard() {
  const fetchWinner = useServerFn(getLastWeekWinner);
  const [winner, setWinner] = useState<any>(null);

  useEffect(() => {
    fetchWinner().then((r) => setWinner(r.winner)).catch(() => {});
  }, []);

  if (!winner) return null;

  return (
    <div className="rounded-2xl border-2 border-gold bg-gradient-to-br from-gold/20 via-background/40 to-background p-5 md:p-6 shadow-[0_0_30px_-10px_rgba(200,151,42,0.5)]">
      <div className="flex flex-wrap items-center gap-5">
        <div className="text-5xl">👑</div>
        {winner.photo_url && (
          <img src={winner.photo_url} alt={winner.winner_artist_name} className="h-20 w-20 rounded-xl object-cover border border-gold/40" />
        )}
        <div className="flex-1 min-w-[200px]">
          <div className="text-[10px] uppercase tracking-[0.2em] text-gold">Last Week's Most Voted Artist</div>
          <div className="font-display text-2xl md:text-3xl text-foreground">{winner.winner_artist_name}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {winner.genre && <span className="text-gold">{winner.genre}</span>}
            {winner.winner_vote_count != null && <> · {winner.winner_vote_count.toLocaleString()} votes</>}
            {winner.play_count != null && <> · {winner.play_count.toLocaleString()} plays</>}
          </div>
        </div>
        {winner.winner_artist_slug && (
          <a
            href={`/discovery/${winner.winner_artist_slug}`}
            className="rounded-full bg-gold px-5 py-2.5 text-sm font-bold text-gold-foreground hover:opacity-90"
          >
            View Profile
          </a>
        )}
      </div>
    </div>
  );
}
