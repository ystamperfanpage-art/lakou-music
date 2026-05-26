import { createFileRoute } from '@tanstack/react-router';
import { supabaseAdmin } from '@/integrations/supabase/client.server';

const RESEND_URL = 'https://connector-gateway.lovable.dev/resend/emails';

function emailHtml(allowance: number) {
  return `<!doctype html><html><body style="margin:0;background:#0f0d0a;color:#eee;font-family:Inter,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0f0d0a;padding:32px 0;">
  <tr><td align="center">
    <table width="560" style="background:#16130e;border:1px solid #2a2317;border-radius:14px;padding:32px;">
      <tr><td>
        <div style="font-size:11px;letter-spacing:.25em;color:#d4af63;text-transform:uppercase;">Lakou Music</div>
        <h1 style="font-family:'Playfair Display',Georgia,serif;color:#fff;margin:12px 0 16px;font-size:26px;">Your weekly event posts have reset</h1>
        <p style="line-height:1.6;color:#d6d2c8;font-size:15px;">
          Your free weekly event posts are ready. You have ${allowance} ${allowance === 1 ? 'post' : 'posts'} available this week.
          Head to Lakou Music to post your event and reach Haiti's music community.
        </p>
        <p style="margin-top:24px;">
          <a href="https://lakoumusic.com/events" style="background:#d4af63;color:#1a1408;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600;">Post an event</a>
        </p>
        <p style="margin-top:32px;font-size:12px;color:#7a7468;">— The Lakou Music Team</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

async function sendEmail(to: string, allowance: number) {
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
      subject: 'Your weekly event posts have reset — Lakou Music',
      html: emailHtml(allowance),
    }),
  }).catch((e) => console.error('Email send failed', e));
}

import { requireCronAuth } from './_auth';

export const Route = createFileRoute('/api/public/cron/weekly-event-reset')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = requireCronAuth(request);
        if (denied) return denied;
        // Idempotent quota wipe
        const { data: oldRows } = await supabaseAdmin.rpc('current_week_start');
        const week = (oldRows as any) || new Date().toISOString().slice(0, 10);
        await supabaseAdmin.from('event_post_quotas').delete().lt('week_start', week);

        // Email Pro + Industry members
        const { data: plans } = await supabaseAdmin
          .from('member_plans')
          .select('user_id, plan')
          .in('plan', ['pro', 'industry']);

        if (!plans || plans.length === 0) return Response.json({ ok: true, sent: 0 });

        let sent = 0;
        for (const row of plans) {
          const { data: u } = await supabaseAdmin.auth.admin.getUserById(row.user_id as string);
          const email = u?.user?.email;
          if (!email) continue;
          const allowance = row.plan === 'industry' ? 3 : 1;
          await sendEmail(email, allowance);
          sent += 1;
        }
        return Response.json({ ok: true, sent });
      },
    },
  },
});
