// Server-only: deliver Milestone 1 / Milestone 2 prizes for the Weekly Challenge.
// Every prize is wrapped in its own try/catch and logged to prize_delivery_log.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  sendEmail,
  notifyAdmin,
  milestone14Email,
  milestone30Email,
  academyInviteEmail,
} from "./emails.server";

type SnippetRow = {
  id: string;
  user_id: string;
  artist_name: string;
  artist_slug: string;
  genre: string | null;
  location: string | null;
  photo_url: string | null;
  mp3_url: string | null;
  play_count: number;
  vote_count: number;
  survival_score: number;
};

async function logPrize(opts: {
  user_id: string;
  snippet_id: string;
  milestone: string;
  prize: string;
  status: "ok" | "failed";
  error?: string;
  details?: any;
}) {
  await supabaseAdmin.from("prize_delivery_log").insert({
    user_id: opts.user_id,
    snippet_id: opts.snippet_id,
    milestone: opts.milestone,
    prize: opts.prize,
    status: opts.status,
    error: opts.error ?? null,
    details: opts.details ?? {},
  });
  if (opts.status === "failed") {
    await notifyAdmin(
      `Prize delivery failed: ${opts.prize}`,
      `<p>Milestone: ${opts.milestone}</p><p>Snippet: ${opts.snippet_id}</p><p>User: ${opts.user_id}</p><p>Error: ${opts.error || "unknown"}</p>`,
      `${opts.snippet_id}:${opts.prize}`,
    );
  }
}

async function getUserEmail(userId: string): Promise<string | null> {
  const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
  return data?.user?.email ?? null;
}

/* =========================================================================
 * MILESTONE 1 — 14 consecutive days in top 3
 * Prizes: verified badge, 14-day profile boost, email, share image link.
 * Idempotent: re-running is safe (champions has UNIQUE(snippet_id, milestone)).
 * ========================================================================= */
export async function awardMilestone1(snippet: SnippetRow) {
  // Idempotency check
  const { data: existing } = await supabaseAdmin
    .from("champions")
    .select("id")
    .eq("snippet_id", snippet.id)
    .eq("milestone", "14_day")
    .maybeSingle();
  if (existing) return { ok: true, skipped: true };

  // Prize 1: verified badge (permanent)
  try {
    await supabaseAdmin
      .from("member_plans")
      .upsert(
        { user_id: snippet.user_id, verified: true, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      );
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "14_day", prize: "verified_badge", status: "ok" });
  } catch (e: any) {
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "14_day", prize: "verified_badge", status: "failed", error: String(e?.message ?? e) });
  }

  // Prize 2: 14-day profile boost
  try {
    const expiry = new Date(Date.now() + 14 * 86_400_000).toISOString();
    await supabaseAdmin
      .from("member_plans")
      .upsert(
        { user_id: snippet.user_id, profile_boosted: true, profile_boost_expiry: expiry, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      );
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "14_day", prize: "profile_boost_14d", status: "ok", details: { expiry } });
  } catch (e: any) {
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "14_day", prize: "profile_boost_14d", status: "failed", error: String(e?.message ?? e) });
  }

  // Insert Hall of Fame entry (14-day)
  try {
    await supabaseAdmin.from("champions").insert({
      user_id: snippet.user_id,
      snippet_id: snippet.id,
      artist_name: snippet.artist_name,
      artist_slug: snippet.artist_slug,
      genre: snippet.genre,
      city: snippet.location,
      photo_url: snippet.photo_url,
      snippet_mp3_url: snippet.mp3_url,
      total_plays: snippet.play_count,
      total_votes: snippet.vote_count,
      survival_score: snippet.survival_score,
      days_survived: 14,
      milestone: "14_day",
    });
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "14_day", prize: "hall_of_fame_14d", status: "ok" });
  } catch (e: any) {
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "14_day", prize: "hall_of_fame_14d", status: "failed", error: String(e?.message ?? e) });
  }

  // Email
  try {
    const email = await getUserEmail(snippet.user_id);
    if (email) {
      const { subject, html } = milestone14Email(snippet.artist_name, snippet.artist_slug);
      await sendEmail({
        to: email,
        subject,
        html,
        template: "milestone_14",
        userId: snippet.user_id,
        dedupeKey: `${snippet.id}:14`,
      });
    }
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "14_day", prize: "email_notification", status: "ok" });
  } catch (e: any) {
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "14_day", prize: "email_notification", status: "failed", error: String(e?.message ?? e) });
  }

  return { ok: true };
}

/* =========================================================================
 * MILESTONE 2 — 30 consecutive days in top 3 (FULL CHAMPION)
 * Prizes: 90d free Industry, 7d homepage feature, 30d boost (extends M1),
 * academy invite, Hall of Fame, snippet -> 'permanent', newsletter feature.
 * ========================================================================= */
export async function awardMilestone2(snippet: SnippetRow) {
  // Idempotency
  const { data: existing } = await supabaseAdmin
    .from("champions")
    .select("id")
    .eq("snippet_id", snippet.id)
    .eq("milestone", "full_champion")
    .maybeSingle();
  if (existing) return { ok: true, skipped: true };

  // Prize 1: 90 days free Industry
  try {
    const { data: currentPlan } = await supabaseAdmin
      .from("member_plans")
      .select("plan")
      .eq("user_id", snippet.user_id)
      .maybeSingle();
    const previousPlan = currentPlan?.plan ?? "free";
    const expiry = new Date(Date.now() + 90 * 86_400_000).toISOString();
    await supabaseAdmin
      .from("member_plans")
      .upsert(
        {
          user_id: snippet.user_id,
          plan: "industry",
          previous_plan: previousPlan === "industry" ? "industry" : previousPlan,
          free_industry_expiry: expiry,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "free_industry_90d", status: "ok", details: { expiry, previousPlan } });
  } catch (e: any) {
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "free_industry_90d", status: "failed", error: String(e?.message ?? e) });
  }

  // Prize 2: 7-day homepage featured artist
  try {
    const endDate = new Date(Date.now() + 7 * 86_400_000).toISOString();
    await supabaseAdmin.from("featured_artists").insert({
      user_id: snippet.user_id,
      snippet_id: snippet.id,
      artist_name: snippet.artist_name,
      artist_slug: snippet.artist_slug,
      genre: snippet.genre,
      city: snippet.location,
      photo_url: snippet.photo_url,
      snippet_mp3_url: snippet.mp3_url,
      end_date: endDate,
    });
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "homepage_feature_7d", status: "ok", details: { endDate } });
  } catch (e: any) {
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "homepage_feature_7d", status: "failed", error: String(e?.message ?? e) });
  }

  // Prize 3: extend profile boost to 30 days
  try {
    const expiry = new Date(Date.now() + 30 * 86_400_000).toISOString();
    await supabaseAdmin
      .from("member_plans")
      .upsert(
        { user_id: snippet.user_id, profile_boosted: true, profile_boost_expiry: expiry, verified: true, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      );
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "profile_boost_30d", status: "ok", details: { expiry } });
  } catch (e: any) {
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "profile_boost_30d", status: "failed", error: String(e?.message ?? e) });
  }

  // Prize 4: academy invite — create request row + send email
  try {
    const email = (await getUserEmail(snippet.user_id)) ?? "";
    // Auto-create the interview request so champions appear in the admin queue
    // even before they click Claim. Service role bypasses RLS.
    await supabaseAdmin.from("academy_interview_requests").insert({
      user_id: snippet.user_id,
      name: snippet.artist_name,
      email,
      source: "full_champion",
      status: "pending",
    });
    if (email) {
      const { subject, html } = academyInviteEmail(snippet.artist_name);
      await sendEmail({ to: email, subject, html, template: "academy_invite", userId: snippet.user_id, dedupeKey: `${snippet.id}:academy` });
    }
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "academy_invite", status: "ok" });
  } catch (e: any) {
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "academy_invite", status: "failed", error: String(e?.message ?? e) });
  }

  // Prize 5: Hall of Fame entry
  try {
    await supabaseAdmin.from("champions").insert({
      user_id: snippet.user_id,
      snippet_id: snippet.id,
      artist_name: snippet.artist_name,
      artist_slug: snippet.artist_slug,
      genre: snippet.genre,
      city: snippet.location,
      photo_url: snippet.photo_url,
      snippet_mp3_url: snippet.mp3_url,
      total_plays: snippet.play_count,
      total_votes: snippet.vote_count,
      survival_score: snippet.survival_score,
      days_survived: 30,
      milestone: "full_champion",
    });
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "hall_of_fame", status: "ok" });
  } catch (e: any) {
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "hall_of_fame", status: "failed", error: String(e?.message ?? e) });
  }

  // Prize 6: permanent snippet
  try {
    await supabaseAdmin
      .from("snippets")
      .update({ status: "permanent", expires_at: null, updated_at: new Date().toISOString() })
      .eq("id", snippet.id);
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "permanent_snippet", status: "ok" });
  } catch (e: any) {
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "permanent_snippet", status: "failed", error: String(e?.message ?? e) });
  }

  // Prize 7: newsletter queue
  try {
    await supabaseAdmin.from("newsletter_queue").insert({
      user_id: snippet.user_id,
      type: "full_champion_feature",
      payload: {
        artist_name: snippet.artist_name,
        artist_slug: snippet.artist_slug,
        genre: snippet.genre,
        city: snippet.location,
        photo_url: snippet.photo_url,
        total_plays: snippet.play_count,
        total_votes: snippet.vote_count,
        survival_score: snippet.survival_score,
      },
    });
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "newsletter_feature", status: "ok" });
  } catch (e: any) {
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "newsletter_feature", status: "failed", error: String(e?.message ?? e) });
  }

  // Email
  try {
    const email = await getUserEmail(snippet.user_id);
    if (email) {
      const { subject, html } = milestone30Email(snippet.artist_name, snippet.artist_slug);
      await sendEmail({ to: email, subject, html, template: "milestone_30", userId: snippet.user_id, dedupeKey: `${snippet.id}:30` });
    }
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "champion_email", status: "ok" });
  } catch (e: any) {
    await logPrize({ user_id: snippet.user_id, snippet_id: snippet.id, milestone: "full_champion", prize: "champion_email", status: "failed", error: String(e?.message ?? e) });
  }

  return { ok: true };
}
