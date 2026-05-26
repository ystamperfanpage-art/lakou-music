// All admin reads/writes. Service-role client bypasses RLS, gated by admin cookie.
import { createServerFn, createMiddleware } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { verifyAdminToken, ADMIN_COOKIE_NAME } from "./admin-session.server";

const requireAdmin = createMiddleware({ type: "function" }).server(async ({ next }) => {
  if (!verifyAdminToken(getCookie(ADMIN_COOKIE_NAME))) {
    throw new Error("Unauthorized");
  }
  return next();
});

/* ---------- Reads ---------- */

export const adminListSubmissions = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("submissions")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const adminListJobs = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("job_postings")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const adminListNewsletter = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("newsletter_subscribers")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const adminListClicks = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("distro_clicks")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(2000);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const adminListInterviews = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("interview_applications")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const adminListAdvertisers = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("advertiser_inquiries")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const adminListMembers = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("member_plans")
      .select("user_id, plan, updated_at")
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const adminGetSetting = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .inputValidator((data: { key: string }) => data)
  .handler(async ({ data }) => {
    const { data: row, error } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", data.key)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return row?.value ?? null;
  });

/* ---------- Writes ---------- */

export const adminUpdateSubmission = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { id: string; patch: { status?: string; verified?: boolean } }) => data)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin
      .from("submissions")
      .update(data.patch)
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteSubmission = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin.from("submissions").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminUpdateJob = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { id: string; status: string }) => data)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin
      .from("job_postings")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteJob = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin.from("job_postings").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminSetSetting = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { key: string; value: string }) => data)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin
      .from("app_settings")
      .upsert({ key: data.key, value: data.value, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminSetMemberPlan = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { user_id: string; plan: "free" | "pro" | "industry" }) => data)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin
      .from("member_plans")
      .upsert({ user_id: data.user_id, plan: data.plan, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- Events ---------- */

export const adminListEvents = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("events")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const adminUpdateEventStatus = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { id: string; status: "pending" | "live" | "rejected" }) => data)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin
      .from("events")
      .update({ status: data.status, updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteEvent = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin.from("events").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- Discovery (Snippets) ---------- */

export const adminListSnippets = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("snippets")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const adminApproveSnippet = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { id: string; isTopArtist?: boolean }) => data)
  .handler(async ({ data }) => {
    const now = new Date();
    const expires = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const { error } = await supabaseAdmin
      .from("snippets")
      .update({
        status: "approved",
        approved_at: now.toISOString(),
        expires_at: expires.toISOString(),
        is_top_artist: !!data.isTopArtist,
        updated_at: now.toISOString(),
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminRejectSnippet = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin
      .from("snippets")
      .update({ status: "rejected", updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteSnippet = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin.from("snippets").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminToggleTopArtist = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { id: string; isTopArtist: boolean }) => data)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin
      .from("snippets")
      .update({ is_top_artist: data.isTopArtist, updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminExtendSnippet = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { id: string; days: number }) => data)
  .handler(async ({ data }) => {
    const { data: row } = await supabaseAdmin
      .from("snippets")
      .select("expires_at")
      .eq("id", data.id)
      .maybeSingle();
    const base = row?.expires_at ? new Date(row.expires_at as string) : new Date();
    const next = new Date(base.getTime() + data.days * 24 * 60 * 60 * 1000);
    const { error } = await supabaseAdmin
      .from("snippets")
      .update({ expires_at: next.toISOString(), updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminGetDiscoverySettings = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { data } = await supabaseAdmin
      .from("discovery_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    return data ?? { id: 1, top_percent_threshold: 20, min_plays: 50, min_votes: 20 };
  });

export const adminUpdateDiscoverySettings = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { top_percent_threshold: number; min_plays: number; min_votes: number }) => data)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin
      .from("discovery_settings")
      .upsert({ id: 1, ...data, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- Weekly Challenge: abuse flags, wallet grants, archive ---------- */

export const adminListAbuseFlags = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("vote_abuse_flags")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const adminMarkAbuseFlagReviewed = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { id: string; reviewed: boolean }) => data)
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin
      .from("vote_abuse_flags")
      .update({ reviewed: data.reviewed })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminGrantVotes = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: { user_id: string; qty: number }) => data)
  .handler(async ({ data }) => {
    const { data: result, error } = await supabaseAdmin.rpc("grant_paid_votes", {
      p_user_id: data.user_id,
      p_qty: data.qty,
    });
    if (error) throw new Error(error.message);
    return result;
  });

export const adminListWeeklyArchive = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("weekly_challenge_archive")
      .select("*")
      .order("week_start", { ascending: false })
      .limit(52);
    if (error) throw new Error(error.message);
    return data ?? [];
  });
