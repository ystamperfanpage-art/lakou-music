import { createFileRoute } from '@tanstack/react-router';
import { supabaseAdmin } from '@/integrations/supabase/client.server';

const RESEND_URL = 'https://connector-gateway.lovable.dev/resend/emails';

async function sendEmail(to: string, subject: string, html: string) {
  const lovable = process.env.LOVABLE_API_KEY;
  const resend = process.env.RESEND_API_KEY;
  if (!lovable || !resend) return false;
  const res = await fetch(RESEND_URL, {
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
  }).catch((e) => {
    console.error('Email send failed', e);
    return null;
  });
  return !!res && (res as Response).ok;
}

function renderEmail(count: number) {
  return `<!doctype html><html><body style="margin:0;background:#ffffff;color:#1a1a1a;font-family:Inter,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;padding:40px 0;"><tr><td align="center">
  <table width="600" style="background:#0D0D0D;border-radius:16px;padding:40px;">
    <tr><td>
      <div style="font-size:11px;letter-spacing:.25em;color:#C8972A;text-transform:uppercase;font-weight:600;">Lakou Music · Discovery</div>
      <h1 style="font-family:'Playfair Display',Georgia,serif;color:#fff;margin:14px 0 18px;font-size:30px;line-height:1.2;">
        New talent just dropped.<br/>Who's breaking through this week?
      </h1>
      <p style="color:#d6d2c8;font-size:16px;line-height:1.65;margin:0 0 18px;">
        <span style="color:#C8972A;font-weight:700;">${count}</span> new ${count === 1 ? 'artist' : 'artists'} just submitted ${count === 1 ? 'a snippet' : 'snippets'} to Lakou Music.
      </p>
      <p style="color:#d6d2c8;font-size:16px;line-height:1.65;margin:0 0 28px;">
        Labels, managers and producers — head to the Discovery page and find your next signing, collab, or booking. Only the most played artists survive the 2-week cut.
      </p>
      <p style="margin:0 0 32px;">
        <a href="https://lakoumusic.com/discovery" style="background:#C8972A;color:#1a1408;padding:14px 28px;border-radius:999px;text-decoration:none;font-weight:700;font-size:14px;letter-spacing:.05em;display:inline-block;">
          Discover New Artists Now
        </a>
      </p>
      <p style="margin:0;font-size:12px;color:#7a7468;">— The Lakou Music Team</p>
    </td></tr>
  </table>
</td></tr></table></body></html>`;
}

import { requireCronAuth } from './_auth';

export const Route = createFileRoute('/api/public/cron/discovery-monday-members')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const denied = requireCronAuth(request);
        if (denied) return denied;
        // Count new snippets approved in the last 7 days
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
        const { count: newCount } = await supabaseAdmin
          .from('snippets')
          .select('id', { count: 'exact', head: true })
          .in('status', ['approved', 'kept'])
          .gte('approved_at', weekAgo);

        const count = newCount ?? 0;
        if (count === 0) {
          return Response.json({ ok: true, sent: 0, reason: 'no_new_snippets' });
        }

        // Collect all member emails (paginated)
        const emails: string[] = [];
        let page = 1;
        const perPage = 1000;
        for (;;) {
          const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
          if (error || !data) break;
          for (const u of data.users) {
            if (u.email && !u.banned_until) emails.push(u.email);
          }
          if (data.users.length < perPage) break;
          page += 1;
          if (page > 20) break;
        }

        const html = renderEmail(count);
        const subject = 'New talent just dropped on Lakou Music — who is breaking through this week?';
        let sent = 0;
        for (const email of emails) {
          const ok = await sendEmail(email, subject, html);
          if (ok) sent += 1;
        }
        return Response.json({ ok: true, sent, total: emails.length, newCount: count });
      },
    },
  },
});
