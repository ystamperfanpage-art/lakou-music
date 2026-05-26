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

function renderNewsletter(top: any[]) {
  const rows = top
    .map(
      (s, i) => `
      <tr><td style="padding:12px 0;border-bottom:1px solid #2a2317;">
        <div style="color:#C8972A;font-size:11px;letter-spacing:.2em;text-transform:uppercase;">#${i + 1}</div>
        <div style="font-family:'Playfair Display',Georgia,serif;color:#fff;font-size:18px;margin-top:4px;">${s.track_title}</div>
        <div style="color:#a8a294;font-size:13px;margin-top:2px;">${s.artist_name} · ${s.genre} · ${s.play_count} plays · ${s.vote_count} votes</div>
      </td></tr>`,
    )
    .join('');
  return `<!doctype html><html><body style="margin:0;background:#0D0D0D;color:#eee;font-family:Inter,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0D0D0D;padding:32px 0;"><tr><td align="center">
  <table width="600" style="background:#161310;border:1px solid #2a2317;border-radius:14px;padding:32px;">
    <tr><td>
      <div style="font-size:11px;letter-spacing:.25em;color:#C8972A;text-transform:uppercase;">Lakou Music · Weekly</div>
      <h1 style="font-family:'Playfair Display',Georgia,serif;color:#fff;margin:12px 0;font-size:28px;">This Week in Haitian Music</h1>
      <p style="color:#d6d2c8;font-size:15px;line-height:1.6;">Here are the underground artists rising on Discovery this week.</p>
      <table width="100%">${rows}</table>
      <p style="margin-top:28px;"><a href="https://lakoumusic.com/discovery" style="background:#C8972A;color:#1a1408;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600;">Listen on Discovery</a></p>
      <p style="margin-top:32px;font-size:12px;color:#7a7468;">— The Lakou Music Team</p>
    </td></tr>
  </table>
</td></tr></table></body></html>`;
}

import { requireCronAuth } from './_auth';

export const Route = createFileRoute('/api/public/cron/discovery-weekly')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const denied = requireCronAuth(request);
        if (denied) return denied;
        // Top 5 by survival_score over the last week
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
        const { data: top } = await supabaseAdmin
          .from('snippets')
          .select('id, artist_name, track_title, genre, play_count, vote_count, survival_score')
          .in('status', ['approved', 'kept'])
          .gte('approved_at', weekAgo)
          .order('survival_score', { ascending: false })
          .limit(5);

        if (!top || top.length === 0) {
          return Response.json({ ok: true, sent: 0, reason: 'no_snippets' });
        }

        const { data: subs } = await supabaseAdmin
          .from('newsletter_subscribers')
          .select('email');

        const html = renderNewsletter(top);
        let sent = 0;
        for (const row of subs ?? []) {
          if (!row.email) continue;
          await sendEmail(row.email, 'This Week in Haitian Music — Lakou Discovery', html);
          sent += 1;
        }
        return Response.json({ ok: true, sent });
      },
    },
  },
});
