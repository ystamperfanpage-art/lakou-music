// Daily cron — runs at 01:00 UTC. Handles all time-based expiries:
// - free Industry → revert plan, send 7d warning
// - profile_boosted → clear when expired
// - featured_artists → prune past end_date
// - snippets nearing expires_at → 3d / 1d warning emails
import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendEmail, industryExpiryWarning, snippetExpiryWarning } from "@/lib/emails.server";
import { requireCronAuth } from "./_auth";

export const Route = createFileRoute("/api/public/cron/expiry-sweeper")({
  server: {
    handlers: {
      GET: async ({ request }) => requireCronAuth(request) ?? handle(),
      POST: async ({ request }) => requireCronAuth(request) ?? handle(),
    },
  },
});

async function handle() {
  const now = new Date();
  const summary: Record<string, number> = {};

  // 1. Free Industry expired → downgrade to previous_plan
  {
    const { data: expired } = await supabaseAdmin
      .from("member_plans")
      .select("user_id, previous_plan, free_industry_expiry")
      .lt("free_industry_expiry", now.toISOString())
      .eq("plan", "industry");
    for (const m of expired ?? []) {
      await supabaseAdmin
        .from("member_plans")
        .update({
          plan: (m as any).previous_plan || "free",
          free_industry_expiry: null,
          previous_plan: null,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", (m as any).user_id);
    }
    summary.industry_downgraded = (expired ?? []).length;
  }

  // 2. Free Industry expiring in 7 days → warning email
  {
    const in7 = new Date(now.getTime() + 7 * 86_400_000).toISOString();
    const in8 = new Date(now.getTime() + 8 * 86_400_000).toISOString();
    const { data: warn } = await supabaseAdmin
      .from("member_plans")
      .select("user_id")
      .gte("free_industry_expiry", in7)
      .lt("free_industry_expiry", in8);
    for (const m of warn ?? []) {
      const { data: u } = await supabaseAdmin.auth.admin.getUserById((m as any).user_id);
      if (u?.user?.email) {
        const { subject, html } = industryExpiryWarning(u.user.email.split("@")[0]);
        await sendEmail({
          to: u.user.email,
          subject,
          html,
          template: "industry_expiry_warning_7d",
          userId: (m as any).user_id,
          dedupeKey: `${(m as any).user_id}:industry_warn_7d`,
        });
      }
    }
    summary.industry_warned = (warn ?? []).length;
  }

  // 3. Profile boost expired → clear
  {
    const { data: expired } = await supabaseAdmin
      .from("member_plans")
      .select("user_id")
      .lt("profile_boost_expiry", now.toISOString())
      .eq("profile_boosted", true);
    for (const m of expired ?? []) {
      await supabaseAdmin
        .from("member_plans")
        .update({ profile_boosted: false, updated_at: new Date().toISOString() })
        .eq("user_id", (m as any).user_id);
    }
    summary.boost_cleared = (expired ?? []).length;
  }

  // 4. Featured artists past end_date → delete
  {
    const { data: expired } = await supabaseAdmin
      .from("featured_artists")
      .select("id")
      .lt("end_date", now.toISOString());
    for (const f of expired ?? []) {
      await supabaseAdmin.from("featured_artists").delete().eq("id", (f as any).id);
    }
    summary.featured_pruned = (expired ?? []).length;
  }

  // 5. Snippet expiry warnings (3 days, 1 day)
  for (const days of [3, 1] as const) {
    const lo = new Date(now.getTime() + days * 86_400_000).toISOString();
    const hi = new Date(now.getTime() + (days + 1) * 86_400_000).toISOString();
    const { data: snips } = await supabaseAdmin
      .from("snippets")
      .select("id, user_id, artist_name, expires_at")
      .gte("expires_at", lo)
      .lt("expires_at", hi)
      .in("status", ["approved", "kept"]);
    for (const s of snips ?? []) {
      const { data: u } = await supabaseAdmin.auth.admin.getUserById((s as any).user_id);
      if (u?.user?.email) {
        const { subject, html } = snippetExpiryWarning((s as any).artist_name, days);
        await sendEmail({
          to: u.user.email,
          subject,
          html,
          template: `snippet_expiry_${days}d`,
          userId: (s as any).user_id,
          dedupeKey: `${(s as any).id}:expiry_${days}d`,
        });
      }
    }
    summary[`snippet_warn_${days}d`] = (snips ?? []).length;
  }

  return Response.json({ ok: true, summary });
}
