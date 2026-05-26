import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireCronAuth } from "./_auth";

// Runs Monday 00:00 UTC. Archives previous week's winner + totals.
export const Route = createFileRoute("/api/public/cron/weekly-challenge-reset")({
  server: {
    handlers: {
      POST: async ({ request }) => requireCronAuth(request) ?? handle(),
      GET: async ({ request }) => requireCronAuth(request) ?? handle(),
    },
  },
});

async function handle() {
  // Previous week boundaries (Monday..Sunday UTC)
  const now = new Date();
  const dow = now.getUTCDay();
  const back = (dow + 6) % 7;
  const thisMonday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - back));
  const prevMonday = new Date(thisMonday.getTime() - 7 * 24 * 60 * 60 * 1000);
  const weekStart = prevMonday.toISOString().slice(0, 10);
  const weekEnd = new Date(thisMonday.getTime() - 1).toISOString().slice(0, 10);

  // Already archived?
  const { data: existing } = await supabaseAdmin
    .from("weekly_challenge_archive")
    .select("id")
    .eq("week_start", weekStart)
    .maybeSingle();
  if (existing) {
    return Response.json({ ok: true, skipped: true, reason: "already_archived", weekStart });
  }

  // Tally votes for the previous week
  const { data: votes, error } = await supabaseAdmin
    .from("snippet_votes")
    .select("snippet_id, is_paid, amount_cents")
    .eq("week_start", weekStart);

  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }

  const totalVotes = votes?.length ?? 0;
  const totalRevenue = (votes ?? []).reduce(
    (sum: number, v: any) => sum + (v.is_paid ? v.amount_cents || 0 : 0),
    0,
  );

  const counts = new Map<string, number>();
  for (const v of votes ?? []) {
    counts.set(v.snippet_id, (counts.get(v.snippet_id) ?? 0) + 1);
  }

  let winnerSnippetId: string | null = null;
  let winnerVoteCount = 0;
  for (const [sid, c] of counts.entries()) {
    if (c > winnerVoteCount) {
      winnerSnippetId = sid;
      winnerVoteCount = c;
    }
  }

  let winnerArtistName: string | null = null;
  let winnerArtistSlug: string | null = null;
  if (winnerSnippetId) {
    const { data: snip } = await supabaseAdmin
      .from("snippets")
      .select("artist_name, artist_slug")
      .eq("id", winnerSnippetId)
      .maybeSingle();
    winnerArtistName = (snip as any)?.artist_name ?? null;
    winnerArtistSlug = (snip as any)?.artist_slug ?? null;
  }

  const { error: insErr } = await supabaseAdmin.from("weekly_challenge_archive").insert({
    week_start: weekStart,
    week_end: weekEnd,
    winner_snippet_id: winnerSnippetId,
    winner_artist_name: winnerArtistName,
    winner_artist_slug: winnerArtistSlug,
    winner_vote_count: winnerVoteCount,
    total_votes: totalVotes,
    total_paid_vote_revenue_cents: totalRevenue,
  });
  if (insErr) {
    return Response.json({ ok: false, error: insErr.message }, { status: 500 });
  }

  return Response.json({
    ok: true,
    weekStart,
    weekEnd,
    winnerSnippetId,
    winnerArtistName,
    winnerVoteCount,
    totalVotes,
    totalRevenueCents: totalRevenue,
  });
}
