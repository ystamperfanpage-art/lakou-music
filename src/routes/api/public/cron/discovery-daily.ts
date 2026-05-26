import { createFileRoute } from '@tanstack/react-router';
import { supabaseAdmin } from '@/integrations/supabase/client.server';

const RESEND_URL = 'https://connector-gateway.lovable.dev/resend/emails';

async function sendEmail(to: string, subject: string, html: string) {
  const lovable = process.env.LOVABLE_API_KEY;
  const resend = process.env.RESEND_API_KEY;
  if (!lovable || !resend) return;
  await fetch(RESEND_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${lovable}`,
      'X-Connection-Api-Key': resend,
    },
    body: JSON.stringify({
      from: 'Lakou Music <onboarding@resend.dev>',
      to: [to],
      subject,
      html,
    }),
  }).catch((e) => console.error('Email send failed', e));
}

function frame(title: string, body: string, cta?: { label: string; url: string }) {
  return `<!doctype html><html><body style="margin:0;background:#0D0D0D;color:#eee;font-family:Inter,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0D0D0D;padding:32px 0;">
  <tr><td align="center">
    <table width="560" style="background:#161310;border:1px solid #2a2317;border-radius:14px;padding:32px;">
      <tr><td>
        <div style="font-size:11px;letter-spacing:.25em;color:#C8972A;text-transform:uppercase;">Lakou Music · Discovery</div>
        <h1 style="font-family:'Playfair Display',Georgia,serif;color:#fff;margin:12px 0 16px;font-size:26px;">${title}</h1>
        <div style="line-height:1.6;color:#d6d2c8;font-size:15px;">${body}</div>
        ${cta ? `<p style="margin-top:24px;"><a href="${cta.url}" style="background:#C8972A;color:#1a1408;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600;">${cta.label}</a></p>` : ''}
        <p style="margin-top:32px;font-size:12px;color:#7a7468;">— The Lakou Music Team</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

async function emailFor(userId: string): Promise<string | null> {
  const { data: u } = await supabaseAdmin.auth.admin.getUserById(userId);
  return u?.user?.email ?? null;
}

import { requireCronAuth } from './_auth';

export const Route = createFileRoute('/api/public/cron/discovery-daily')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = requireCronAuth(request);
        if (denied) return denied;
        const now = new Date();
        const summary = { warned11: 0, warned13: 0, kept: 0, expired: 0, milestonesEmailed: 0, keptRemoved: 0 };

        // Load discovery settings
        const { data: settings } = await supabaseAdmin
          .from('discovery_settings')
          .select('*')
          .eq('id', 1)
          .maybeSingle();
        const minPlays = (settings?.min_plays as number) ?? 50;
        const minVotes = (settings?.min_votes as number) ?? 20;
        const topPct = (settings?.top_percent_threshold as number) ?? 20;

        // 1. Active approved snippets — handle warnings, expiry, milestones
        const { data: active } = await supabaseAdmin
          .from('snippets')
          .select('*')
          .eq('status', 'approved');

        const activeRows = active ?? [];

        // Day 11 / Day 13 warnings + final expiry decision
        for (const s of activeRows) {
          if (!s.approved_at || !s.expires_at) continue;
          const approvedAt = new Date(s.approved_at as string).getTime();
          const expiresAt = new Date(s.expires_at as string).getTime();
          const ageDays = (now.getTime() - approvedAt) / 86400000;
          const email = await emailFor(s.user_id as string);

          if (!s.warning_11_sent && ageDays >= 11 && ageDays < 13 && email) {
            await sendEmail(email, '3 days left on Discovery — Lakou Music', frame(
              `3 days left, ${s.artist_name}`,
              `Your snippet "<strong>${s.track_title}</strong>" has 3 days remaining. You currently have <strong>${s.play_count} plays</strong> and <strong>${s.vote_count} votes</strong>. Push your campaign link to survive past Day 14.`,
              { label: 'View on Discovery', url: `https://lakoumusic.com/discovery/${s.artist_slug}` }
            ));
            await supabaseAdmin.from('snippets').update({ warning_11_sent: true }).eq('id', s.id);
            summary.warned11 += 1;
          }
          if (!s.warning_13_sent && ageDays >= 13 && ageDays < 14 && email) {
            await sendEmail(email, 'Final day on Discovery — Lakou Music', frame(
              `Final day, ${s.artist_name}`,
              `Today is the last day of your run. ${s.play_count} plays, ${s.vote_count} votes so far. Share your link now.`,
              { label: 'View on Discovery', url: `https://lakoumusic.com/discovery/${s.artist_slug}` }
            ));
            await supabaseAdmin.from('snippets').update({ warning_13_sent: true }).eq('id', s.id);
            summary.warned13 += 1;
          }

          // Vote-count milestone emails
          const milestones = [10, 50, 100];
          const newMilestone = milestones.filter((m) => (s.vote_count ?? 0) >= m).pop();
          if (newMilestone && (s.last_milestone ?? 0) < newMilestone && email) {
            await sendEmail(email, `${newMilestone} votes on Discovery 🔥`, frame(
              `${newMilestone} votes, ${s.artist_name}!`,
              `Your snippet "<strong>${s.track_title}</strong>" just hit ${newMilestone} votes. The community is listening.`,
              { label: 'See your stats', url: 'https://lakoumusic.com/dashboard' }
            ));
            await supabaseAdmin.from('snippets').update({ last_milestone: newMilestone }).eq('id', s.id);
            summary.milestonesEmailed += 1;
          }
        }

        // 2. Expiry decision: process snippets past expires_at
        const expiringNow = activeRows.filter((s) => s.expires_at && new Date(s.expires_at as string).getTime() <= now.getTime());
        if (expiringNow.length > 0) {
          // Determine top score cutoff: top X% of expiring scores
          const scores = expiringNow.map((s) => s.survival_score ?? 0).sort((a, b) => b - a);
          const cutoffIdx = Math.max(0, Math.floor(scores.length * (topPct / 100)) - 1);
          const cutoff = scores[cutoffIdx] ?? 0;

          for (const s of expiringNow) {
            const meets = (s.play_count ?? 0) >= minPlays || (s.vote_count ?? 0) >= minVotes;
            const inTopPct = (s.survival_score ?? 0) >= cutoff;
            const email = await emailFor(s.user_id as string);
            const survives = meets && inTopPct;
            if (survives) {
              await supabaseAdmin.from('snippets').update({ status: 'kept', kept_last_check_at: now.toISOString() }).eq('id', s.id);
              summary.kept += 1;
              if (email) await sendEmail(email, 'You made it — Lakou Music Discovery', frame(
                `You made it, ${s.artist_name}!`,
                `Your snippet "<strong>${s.track_title}</strong>" survived its 14-day run with ${s.play_count} plays and ${s.vote_count} votes. It now lives on as a Top Artist on Discovery.`,
                { label: 'View your page', url: `https://lakoumusic.com/discovery/${s.artist_slug}` }
              ));
            } else {
              // Archive then mark expired
              await supabaseAdmin.from('snippets_archive').insert({
                original_snippet_id: s.id,
                user_id: s.user_id,
                artist_name: s.artist_name,
                track_title: s.track_title,
                genre: s.genre,
                total_plays: s.play_count,
                total_votes: s.vote_count,
                survival_score: s.survival_score,
                approved_at: s.approved_at,
                expired_at: now.toISOString(),
                looking_for: s.looking_for,
                location: s.location,
              });
              await supabaseAdmin.from('snippets').update({ status: 'expired' }).eq('id', s.id);
              summary.expired += 1;
              if (email) await sendEmail(email, 'Your run on Discovery ended', frame(
                `Run ended, ${s.artist_name}`,
                `Your 14-day run wrapped with ${s.play_count} plays and ${s.vote_count} votes. You can resubmit anytime from your dashboard.`,
                { label: 'Resubmit', url: 'https://lakoumusic.com/dashboard' }
              ));
            }
          }
        }

        // 3. Kept snippets: 30-day plays check
        const { data: kept } = await supabaseAdmin
          .from('snippets')
          .select('*')
          .eq('status', 'kept');

        for (const s of kept ?? []) {
          const lastCheck = s.kept_last_check_at ? new Date(s.kept_last_check_at as string) : new Date(s.approved_at as string);
          const since = (now.getTime() - lastCheck.getTime()) / 86400000;
          if (since < 30) continue;

          const { count } = await supabaseAdmin
            .from('snippet_plays')
            .select('id', { count: 'exact', head: true })
            .eq('snippet_id', s.id)
            .gte('created_at', lastCheck.toISOString());

          const recentPlays = count ?? 0;
          const email = await emailFor(s.user_id as string);

          if (recentPlays < 10) {
            if (!s.kept_warning_sent) {
              if (email) await sendEmail(email, 'Low activity on your kept snippet', frame(
                'Low activity warning',
                `Your kept snippet "<strong>${s.track_title}</strong>" had only ${recentPlays} plays in the last 30 days. If activity stays low, we'll archive it next cycle.`,
                { label: 'Share your link', url: `https://lakoumusic.com/discovery/${s.artist_slug}` }
              ));
              await supabaseAdmin.from('snippets').update({ kept_warning_sent: true, kept_last_check_at: now.toISOString() }).eq('id', s.id);
            } else {
              // Second strike → archive
              await supabaseAdmin.from('snippets_archive').insert({
                original_snippet_id: s.id,
                user_id: s.user_id,
                artist_name: s.artist_name,
                track_title: s.track_title,
                genre: s.genre,
                total_plays: s.play_count,
                total_votes: s.vote_count,
                survival_score: s.survival_score,
                approved_at: s.approved_at,
                expired_at: now.toISOString(),
                looking_for: s.looking_for,
                location: s.location,
              });
              await supabaseAdmin.from('snippets').update({ status: 'expired' }).eq('id', s.id);
              summary.keptRemoved += 1;
              if (email) await sendEmail(email, 'Snippet archived', frame(
                'Archived',
                `Your kept snippet "<strong>${s.track_title}</strong>" was archived due to low recent activity. Resubmit anytime.`,
                { label: 'Resubmit', url: 'https://lakoumusic.com/dashboard' }
              ));
            }
          } else {
            await supabaseAdmin.from('snippets').update({ kept_warning_sent: false, kept_last_check_at: now.toISOString() }).eq('id', s.id);
          }
        }

        return Response.json({ ok: true, ...summary });
      },
    },
  },
});
