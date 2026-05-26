// Daily cron — runs at 00:05 UTC. Ranks all active snippets, writes daily_rankings,
// updates streak counters, triggers milestone prizes, marks expired snippets for deletion.
import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { awardMilestone1, awardMilestone2 } from "@/lib/prize-delivery.server";
import { requireCronAuth } from "./_auth";

export const Route = createFileRoute("/api/public/cron/daily-streak-tracker")({
  server: {
    handlers: {
      GET: async ({ request }) => requireCronAuth(request) ?? handle(),
      POST: async ({ request }) => requireCronAuth(request) ?? handle(),
    },
  },
});

async function handle() {
  const today = new Date().toISOString().slice(0, 10);
  const yesterdayDate = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

  // 1. Load all active snippets
  const { data: snippets, error: sErr } = await supabaseAdmin
    .from("snippets")
    .select("id, user_id, artist_name, artist_slug, genre, location, photo_url, mp3_url, play_count, vote_count, survival_score, status, consecutive_days_in_top3, consecutive_days_outside_top3, peaked_top3, approved_at")
    .in("status", ["approved", "kept", "permanent"]);
  if (sErr) return Response.json({ ok: false, error: sErr.message }, { status: 500 });

  if (!snippets || snippets.length === 0) {
    return Response.json({ ok: true, message: "no active snippets" });
  }

  // 2. Rank by survival_score desc, tiebreak votes desc, plays desc
  const ranked = [...snippets].sort((a: any, b: any) => {
    if (b.survival_score !== a.survival_score) return b.survival_score - a.survival_score;
    if (b.vote_count !== a.vote_count) return b.vote_count - a.vote_count;
    return b.play_count - a.play_count;
  });

  // 3. Load yesterday's top 3 to compute daily play/vote deltas (best-effort)
  const { data: yesterdayRanks } = await supabaseAdmin
    .from("daily_rankings")
    .select("snippet_id, total_plays, total_votes, rank_position")
    .eq("date", yesterdayDate);
  const yesterdayMap = new Map<string, { total_plays: number; total_votes: number; rank_position: number }>();
  (yesterdayRanks ?? []).forEach((r: any) =>
    yesterdayMap.set(r.snippet_id, { total_plays: r.total_plays, total_votes: r.total_votes, rank_position: r.rank_position }),
  );

  // 4. Write daily_rankings (upsert per snippet)
  const rankingRows = ranked.map((s: any, idx: number) => {
    const y = yesterdayMap.get(s.id);
    return {
      snippet_id: s.id,
      user_id: s.user_id,
      artist_name: s.artist_name,
      date: today,
      rank_position: idx + 1,
      plays_today: y ? Math.max(0, s.play_count - y.total_plays) : 0,
      votes_today: y ? Math.max(0, s.vote_count - y.total_votes) : 0,
      total_plays: s.play_count,
      total_votes: s.vote_count,
      survival_score: s.survival_score,
    };
  });
  await supabaseAdmin.from("daily_rankings").upsert(rankingRows, { onConflict: "snippet_id,date" });

  // 5. Update streak counters & trigger milestones
  const milestone1Awarded: string[] = [];
  const milestone2Awarded: string[] = [];
  const toMarkExpired: string[] = [];

  for (let i = 0; i < ranked.length; i++) {
    const s: any = ranked[i];
    const inTop3Today = i < 3;
    const wasTop3Yesterday = yesterdayMap.get(s.id)?.rank_position && (yesterdayMap.get(s.id)!.rank_position <= 3);
    let newStreak = s.consecutive_days_in_top3 ?? 0;
    let newOutside = s.consecutive_days_outside_top3 ?? 0;
    let peaked = s.peaked_top3 ?? false;

    if (inTop3Today) {
      newStreak = wasTop3Yesterday ? newStreak + 1 : Math.max(newStreak, 1);
      newOutside = 0;
      peaked = true;
    } else {
      newOutside = (newOutside ?? 0) + 1;
      // streak does NOT reset immediately; only after sustained absence
      if (newOutside >= 1) newStreak = 0;
    }

    await supabaseAdmin
      .from("snippets")
      .update({
        consecutive_days_in_top3: newStreak,
        consecutive_days_outside_top3: newOutside,
        peaked_top3: peaked,
        last_ranked_at: new Date().toISOString(),
      })
      .eq("id", s.id);

    // Milestone triggers (only fire when newly reached)
    const prevStreak = s.consecutive_days_in_top3 ?? 0;
    if (newStreak === 14 && prevStreak < 14) {
      try {
        await awardMilestone1({ ...s, survival_score: s.survival_score });
        milestone1Awarded.push(s.id);
      } catch (e) {
        console.error("M1 award failed", s.id, e);
      }
    }
    if (newStreak === 30 && prevStreak < 30) {
      try {
        await awardMilestone2({ ...s, survival_score: s.survival_score });
        milestone2Awarded.push(s.id);
      } catch (e) {
        console.error("M2 award failed", s.id, e);
      }
    }

    // Snippet lifespan check (skip permanent snippets)
    if (s.status === "permanent") continue;

    const approvedAt = s.approved_at ? new Date(s.approved_at).getTime() : null;
    const daysActive = approvedAt ? (Date.now() - approvedAt) / 86_400_000 : 0;

    // Rule 1: 14+ days active and never peaked → delete
    if (approvedAt && daysActive >= 15 && !peaked) {
      toMarkExpired.push(s.id);
    }
    // Rule 2: previously peaked but dropped for 7 consecutive days → delete
    if (peaked && newOutside >= 7) {
      toMarkExpired.push(s.id);
    }
  }

  // 6. Archive + delete expired snippets
  for (const id of toMarkExpired) {
    try {
      const { data: snip } = await supabaseAdmin
        .from("snippets")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (!snip) continue;
      await supabaseAdmin.from("snippets_archive").insert({
        original_snippet_id: snip.id,
        user_id: snip.user_id,
        artist_name: snip.artist_name,
        track_title: snip.track_title,
        genre: snip.genre,
        total_plays: snip.play_count,
        total_votes: snip.vote_count,
        survival_score: snip.survival_score,
        approved_at: snip.approved_at,
        expired_at: new Date().toISOString(),
        looking_for: snip.looking_for,
        location: snip.location,
      });
      if (snip.mp3_path) {
        await supabaseAdmin.storage.from("snippet-audio").remove([snip.mp3_path]);
      }
      await supabaseAdmin.from("snippets").delete().eq("id", id);
    } catch (e) {
      console.error("expire snippet failed", id, e);
    }
  }

  return Response.json({
    ok: true,
    date: today,
    ranked: ranked.length,
    milestone1: milestone1Awarded.length,
    milestone2: milestone2Awarded.length,
    expired: toMarkExpired.length,
  });
}
