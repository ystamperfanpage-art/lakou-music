import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ALLOWED_GENRES = ["Kompa", "Rasin", "Rap Kreyòl", "Zouk", "Afro-Kompa", "Other"] as const;
const ALLOWED_MOODS = ["Hype", "Smooth", "Emotional", "Party", "Conscious", "Spiritual", "Love", "Street"] as const;
const ALLOWED_LOOKING = ["Record Deal", "Producer", "Collab", "Booking", "Management", "Publishing Deal"] as const;

export const SNIPPET_GENRES = ALLOWED_GENRES;
export const SNIPPET_MOODS = ALLOWED_MOODS;
export const SNIPPET_LOOKING_FOR = ALLOWED_LOOKING;

export const VOTE_LIMITS = { free: 3, pro: 10, industry: 25 } as const;

function adminClient() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}

function publicAnonClient() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!);
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

const SubmitSchema = z.object({
  artistName: z.string().trim().min(1).max(80),
  trackTitle: z.string().trim().min(1).max(120),
  genre: z.enum(ALLOWED_GENRES),
  moodTags: z.array(z.enum(ALLOWED_MOODS)).max(8),
  lookingFor: z.array(z.enum(ALLOWED_LOOKING)).max(6),
  bioLine: z.string().trim().max(100).optional().default(""),
  location: z.string().trim().max(80).optional().default(""),
  mp3Url: z.string().url(),
  mp3Path: z.string().min(1),
  photoUrl: z.string().url().optional().nullable(),
  photoPath: z.string().optional().nullable(),
  durationSeconds: z.number().min(15).max(30),
});

export const submitSnippet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: z.infer<typeof SubmitSchema>) => SubmitSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const admin = adminClient();

    // Replace any existing pending snippet for this user
    await admin.from("snippets").delete().eq("user_id", userId).eq("status", "pending");

    // Build unique slug
    let base = slugify(data.artistName) || `artist-${userId.slice(0, 6)}`;
    let slug = base;
    for (let i = 1; i < 50; i++) {
      const { data: existing } = await admin.from("snippets").select("id").eq("artist_slug", slug).maybeSingle();
      if (!existing) break;
      slug = `${base}-${i + 1}`;
    }

    const { data: row, error } = await admin
      .from("snippets")
      .insert({
        user_id: userId,
        artist_name: data.artistName,
        artist_slug: slug,
        track_title: data.trackTitle,
        genre: data.genre,
        mood_tags: data.moodTags,
        looking_for: data.lookingFor,
        bio_line: data.bioLine || null,
        location: data.location || null,
        mp3_url: data.mp3Url,
        mp3_path: data.mp3Path,
        photo_url: data.photoUrl || null,
        photo_path: data.photoPath || null,
        terms_agreed_at: new Date().toISOString(),
        status: "pending",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);

    // Fire-and-forget admin notification — never block submission on email.
    try {
      const { notifyAdminOfSubmission } = await import("@/lib/email/notify-admin.server");
      await notifyAdminOfSubmission({
        kind: "snippet",
        title: `${data.artistName} — ${data.trackTitle}`,
        submittedBy: data.artistName,
        idempotencyKey: `snippet-admin-${row.id}`,
        facts: [
          { label: "Genre", value: data.genre },
          { label: "Mood", value: data.moodTags.join(", ") || "—" },
          { label: "Looking for", value: data.lookingFor.join(", ") || "—" },
          { label: "Location", value: data.location || "—" },
          { label: "Duration", value: `${data.durationSeconds}s` },
        ],
        reviewUrl: "https://lakoumusic.com/admin",
      });
    } catch (e) {
      console.error("snippet admin notify failed", e);
    }

    return { ok: true, id: row.id };
  });

export const getMySnippet = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: snippet } = await supabase
      .from("snippets")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!snippet) return { snippet: null, campaignClicks: 0, campaignConversions: 0 };

    const admin = adminClient();
    const { data: clicks } = await admin
      .from("snippet_campaign_clicks")
      .select("converted_to_vote")
      .eq("snippet_id", snippet.id);
    const total = clicks?.length ?? 0;
    const conversions = clicks?.filter((c: any) => c.converted_to_vote).length ?? 0;
    return { snippet, campaignClicks: total, campaignConversions: conversions };
  });

export const getMyVoteStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase.rpc("get_my_weekly_vote_status");
    if (error) throw new Error(error.message);
    const s = (data ?? {}) as {
      authenticated?: boolean;
      plan?: "free" | "pro" | "industry";
      limit?: number;
      used?: number;
      remaining?: number;
      paid_this_week?: number;
      spent_cents_this_week?: number;
      wallet?: number;
      week_start?: string;
    };
    return {
      plan: (s.plan ?? "free") as "free" | "pro" | "industry",
      limit: s.limit ?? 3,
      used: s.used ?? 0,
      remaining: s.remaining ?? 0,
      paidThisWeek: s.paid_this_week ?? 0,
      spentCentsThisWeek: s.spent_cents_this_week ?? 0,
      wallet: s.wallet ?? 0,
      weekStart: s.week_start ?? null,
      // legacy field kept for old callers, no longer used to disable votes
      votedSnippetIds: [] as string[],
    };
  });

export const castSnippetVote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { snippetId: string }) => z.object({ snippetId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const ip =
      getRequestHeader("cf-connecting-ip") ||
      getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ||
      null;

    const { data: result, error } = await supabase.rpc("cast_snippet_vote", {
      p_snippet_id: data.snippetId,
      p_ip: (ip as any),
    });
    if (error) throw new Error(error.message);
    return result as {
      ok: boolean;
      error?: string;
      new_vote_count?: number;
      weekly_remaining?: number;
      wallet?: number;
      used_paid?: boolean;
      limit?: number;
    };
  });

export const getLastWeekWinner = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicAnonClient();
  const { data } = await sb
    .from("weekly_challenge_archive")
    .select("*")
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return { winner: null };
  // Only show for first 24h after creation
  const ageMs = Date.now() - new Date((data as any).created_at).getTime();
  if (ageMs > 24 * 60 * 60 * 1000) return { winner: null };
  // Enrich with snippet photo if available
  let photo: string | null = null;
  if ((data as any).winner_snippet_id) {
    const { data: snip } = await sb
      .from("snippets")
      .select("photo_url, genre, play_count")
      .eq("id", (data as any).winner_snippet_id)
      .maybeSingle();
    photo = (snip as any)?.photo_url ?? null;
    return { winner: { ...(data as any), photo_url: photo, genre: (snip as any)?.genre ?? null, play_count: (snip as any)?.play_count ?? null } };
  }
  return { winner: { ...(data as any), photo_url: null } };
});


export const recordSnippetPlay = createServerFn({ method: "POST" })
  .inputValidator((d: { snippetId: string }) => z.object({ snippetId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const sb = publicAnonClient();
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const ip =
      getRequestHeader("cf-connecting-ip") ||
      getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ||
      null;
    const { data: result, error } = await sb.rpc("record_snippet_play", {
      p_snippet_id: data.snippetId,
      p_ip: (ip as any),
    });
    if (error) throw new Error(error.message);
    return result as { ok: boolean; counted: boolean; play_count: number };
  });

export const recordCampaignClick = createServerFn({ method: "POST" })
  .inputValidator((d: { snippetId: string }) => z.object({ snippetId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const admin = adminClient();
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const ip =
      getRequestHeader("cf-connecting-ip") ||
      getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ||
      null;
    await admin.from("snippet_campaign_clicks").insert({ snippet_id: data.snippetId, visitor_ip: ip });
    return { ok: true };
  });

export const listDiscoverySnippets = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicAnonClient();
  const { data: active, error: e1 } = await sb
    .from("snippets")
    .select("id, user_id, artist_name, artist_slug, track_title, genre, mood_tags, looking_for, bio_line, mp3_url, photo_url, location, play_count, vote_count, survival_score, status, approved_at, expires_at, is_top_artist, consecutive_days_in_top3, peaked_top3")
    .in("status", ["approved", "kept", "permanent"])
    .order("survival_score", { ascending: false })
    .limit(500);
  if (e1) throw new Error(e1.message);

  // Weekly votes for top-3 (this week starting Monday UTC)
  const now = new Date();
  const dow = now.getUTCDay();
  const back = (dow + 6) % 7;
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - back));
  const { data: weekVotes } = await sb
    .from("snippet_votes")
    .select("snippet_id")
    .gte("created_at", monday.toISOString());
  const weeklyMap = new Map<string, number>();
  (weekVotes ?? []).forEach((v: any) => weeklyMap.set(v.snippet_id, (weeklyMap.get(v.snippet_id) ?? 0) + 1));
  const totalThisWeek = weekVotes?.length ?? 0;

  return { snippets: active ?? [], weeklyVotes: Object.fromEntries(weeklyMap), totalThisWeek, weekStart: monday.toISOString() };
});

export const resubmitSnippet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const admin = adminClient();
    // Reset expired or kept snippet to pending so they re-enter the queue
    const { data: existing } = await admin
      .from("snippets")
      .select("id, status")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!existing) throw new Error("No snippet to resubmit");
    if (existing.status === "approved") throw new Error("Snippet already active");
    await admin
      .from("snippets")
      .update({
        status: "pending",
        approved_at: null,
        expires_at: null,
        play_count: 0,
        vote_count: 0,
        survival_score: 0,
        last_milestone: 0,
        warning_11_sent: false,
        warning_13_sent: false,
        kept_warning_sent: false,
        kept_last_check_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id);
    return { ok: true };
  });

export const getArtistBySlug = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string().min(1).max(80) }).parse(d))
  .handler(async ({ data }) => {
    const sb = publicAnonClient();
    const { data: snippet } = await sb
      .from("snippets")
      .select("id, user_id, artist_name, artist_slug, track_title, genre, mood_tags, looking_for, bio_line, mp3_url, photo_url, location, play_count, vote_count, survival_score, status, approved_at, expires_at, is_top_artist")
      .in("status", ["approved", "kept", "permanent"])
      .eq("artist_slug", data.slug)
      .maybeSingle();
    return snippet;
  });

export const listLeaderboard = createServerFn({ method: "GET" }).handler(async () => {
  const admin = adminClient();
  const { data } = await admin
    .from("snippets")
    .select("id, artist_name, artist_slug, track_title, genre, photo_url, play_count, vote_count, survival_score, status, location")
    .in("status", ["approved", "kept", "permanent"]);
  const rows = data ?? [];
  const overall = [...rows].sort((a: any, b: any) => b.survival_score - a.survival_score).slice(0, 50);
  const mostPlayed = [...rows].sort((a: any, b: any) => b.play_count - a.play_count).slice(0, 50);
  const mostVoted = [...rows].sort((a: any, b: any) => b.vote_count - a.vote_count).slice(0, 50);
  return { overall, mostPlayed, mostVoted };
});

/* ---------- Weekly featured backing ("This week I'm backing") ---------- */

export const setWeeklyBacking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { snippetId: string; backerName: string }) =>
    z.object({ snippetId: z.string().uuid(), backerName: z.string().trim().min(1).max(80) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: result, error } = await supabase.rpc("set_weekly_backing", {
      p_snippet_id: data.snippetId,
      p_name: data.backerName,
    });
    if (error) throw new Error(error.message);
    return result as { ok: boolean; error?: string };
  });

export const getMyWeeklyPicks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase.rpc("get_my_weekly_picks");
    if (error) throw new Error(error.message);
    return (data ?? []) as Array<{
      snippet_id: string;
      artist_name: string;
      track_title: string;
      genre: string;
      vote_count_for_user: number;
    }>;
  });

export const listSnippetBackers = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicAnonClient();
  // Compute this week's Monday UTC
  const now = new Date();
  const dow = now.getUTCDay();
  const back = (dow + 6) % 7;
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - back));
  const weekStart = monday.toISOString().slice(0, 10);
  const { data, error } = await sb
    .from("weekly_backings")
    .select("snippet_id, backer_name, created_at")
    .eq("week_start", weekStart)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const map: Record<string, string[]> = {};
  for (const row of (data ?? []) as Array<{ snippet_id: string; backer_name: string | null }>) {
    if (!row.backer_name) continue;
    if (!map[row.snippet_id]) map[row.snippet_id] = [];
    if (map[row.snippet_id].length < 3) map[row.snippet_id].push(row.backer_name);
  }
  return map;
});
