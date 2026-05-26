// Server-only email helpers. Wraps Resend + logs every send to email_send_log.
// All emails throttle via email_send_log to avoid duplicates.
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const FROM_DEFAULT = "Lakou Music <champion@lakoumusic.com>";
const ADMIN_EMAIL = process.env.ADMIN_NOTIFICATION_EMAIL || "admin@lakoumusic.com";
const SITE_URL = "https://lakoumusic.com";

type SendArgs = {
  to: string;
  subject: string;
  html: string;
  template: string;
  userId?: string | null;
  dedupeKey?: string; // if set, skip when an entry already exists for this template+key
};

export async function sendEmail(args: SendArgs): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    await logEmail({ ...args, status: "failed", error: "no_resend_key" });
    return { ok: false, error: "no_resend_key" };
  }

  // Dedupe
  if (args.dedupeKey) {
    const { data: existing } = await supabaseAdmin
      .from("email_send_log")
      .select("id")
      .eq("template_name", args.template)
      .contains("metadata", { dedupe: args.dedupeKey })
      .limit(1)
      .maybeSingle();
    if (existing) return { ok: true, skipped: true };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_DEFAULT,
        to: [args.to],
        subject: args.subject,
        html: args.html,
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      await logEmail({ ...args, status: "failed", error: txt.slice(0, 500) });
      return { ok: false, error: txt };
    }
    await logEmail({ ...args, status: "sent" });
    return { ok: true };
  } catch (e: any) {
    await logEmail({ ...args, status: "failed", error: String(e?.message ?? e).slice(0, 500) });
    return { ok: false, error: String(e?.message ?? e) };
  }
}

async function logEmail(args: SendArgs & { status: "sent" | "failed"; error?: string }) {
  try {
    await supabaseAdmin.from("email_send_log").insert({
      recipient_email: args.to,
      recipient_user_id: args.userId ?? null,
      template_name: args.template,
      subject: args.subject,
      status: args.status,
      error_message: args.error ?? null,
      metadata: args.dedupeKey ? { dedupe: args.dedupeKey } : {},
    });
  } catch {
    /* swallow */
  }
}

export async function notifyAdmin(subject: string, html: string, dedupeKey?: string) {
  return sendEmail({
    to: ADMIN_EMAIL,
    subject: `[Lakou Music] ${subject}`,
    html,
    template: "admin_alert",
    dedupeKey,
  });
}

/* ---------- Templates (HTML strings) ---------- */

function shell(content: string) {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#0a0a0a;color:#fff;font-family:-apple-system,Segoe UI,Roboto,sans-serif">
    <div style="max-width:600px;margin:0 auto;padding:32px 24px;background:#0f0f10">
      <div style="font-size:14px;letter-spacing:0.3em;color:#d4af37;margin-bottom:8px">LAKOU MUSIC</div>
      ${content}
      <hr style="border:none;border-top:1px solid #222;margin:32px 0"/>
      <div style="color:#666;font-size:12px">© Lakou Music — <a href="${SITE_URL}" style="color:#d4af37;text-decoration:none">lakoumusic.com</a></div>
    </div>
  </body></html>`;
}

function goldButton(href: string, label: string) {
  return `<a href="${href}" style="display:inline-block;padding:14px 28px;background:#d4af37;color:#0a0a0a;text-decoration:none;font-weight:700;border-radius:8px;margin-top:16px">${label}</a>`;
}

export function milestone14Email(artistName: string, slug: string) {
  return {
    subject: "🔥 14 days at the top — you earned it",
    html: shell(`
      <h1 style="color:#d4af37;font-size:28px;margin:0 0 16px">14 Days at the Top</h1>
      <p>Congratulations <strong>${escape(artistName)}</strong>.</p>
      <p>You have been in the top 3 on Lakou Music for 14 straight days. The Haitian music community has been voting for you week after week and you are still standing.</p>
      <p><strong>Here is what you just earned automatically:</strong></p>
      <ul>
        <li>✅ Verified Badge — permanently on your profile right now</li>
        <li>✅ Profile Boost — top of the Network directory for the next 14 days</li>
      </ul>
      <p>But the real prize is still ahead. Stay in the top 3 for 30 total consecutive days and you win the <strong>FULL CHAMPION PACKAGE</strong>:</p>
      <ul>
        <li>👑 Industry Membership free for 3 months ($105)</li>
        <li>👑 Homepage Featured Artist for 7 days</li>
        <li>👑 Profile Boost extended to 30 days</li>
        <li>👑 Academy Interview Invitation</li>
        <li>👑 Hall of Fame permanent entry</li>
        <li>👑 Permanent Snippet on Discovery forever</li>
        <li>👑 Full Newsletter Feature</li>
      </ul>
      <p>You are halfway there. 16 more days. Keep sharing. Keep pushing. The industry is watching.</p>
      ${goldButton(`${SITE_URL}/share/14day/${slug}`, "Share My 14 Day Achievement")}
      <p style="color:#999;margin-top:24px">— The Lakou Music Team</p>
    `),
  };
}

export function milestone30Email(artistName: string, slug: string) {
  return {
    subject: "👑 30 days. You are the Lakou Music Full Champion.",
    html: shell(`
      <h1 style="color:#d4af37;font-size:32px;margin:0 0 16px">👑 Full Champion</h1>
      <p>Congratulations <strong>${escape(artistName)}</strong>.</p>
      <p>30 days. Top 3. Never dropped. Four full weeks of the Haitian music community voting for you and you never lost your spot.</p>
      <p><strong>You are officially a Lakou Music Full Champion.</strong></p>
      <p>On top of your 14 day prizes here is everything you just earned automatically:</p>
      <ul>
        <li>👑 Industry Membership — FREE for 90 days (value $105)</li>
        <li>👑 Homepage Featured Artist — 7 days starting right now</li>
        <li>👑 Profile Boost — extended to 30 days from today</li>
        <li>👑 Academy Interview Invitation</li>
        <li>👑 Hall of Fame — your name is permanently on lakoumusic.com/champions</li>
        <li>👑 Permanent Snippet — your music stays on Discovery forever</li>
        <li>👑 Newsletter Full Feature — going to every member this week</li>
      </ul>
      <p>Total prize value: over $165 plus permanent career exposure to Haiti's music industry.</p>
      <p>30 days. You proved it was not luck.</p>
      ${goldButton(`${SITE_URL}/dashboard?claim_interview=1`, "Claim My Academy Interview")}
      <br/>
      ${goldButton(`${SITE_URL}/share/champion/${slug}`, "Share My Championship")}
      <p style="color:#999;margin-top:24px">— The Lakou Music Team</p>
    `),
  };
}

export function mondayResetEmail(votesAvailable: number, topArtists: Array<{ name: string; plays: number; votes: number }>) {
  const topHtml = topArtists.slice(0, 3).map((a, i) =>
    `<li><strong>#${i + 1} ${escape(a.name)}</strong> — ${a.plays} plays, ${a.votes} votes</li>`
  ).join("");
  return {
    subject: "New votes ready — the battle continues on Lakou Music 🔥",
    html: shell(`
      <h1 style="color:#d4af37;font-size:24px;margin:0 0 16px">New week, new battle</h1>
      <p>Your votes have reset. You have <strong>${votesAvailable}</strong> votes ready.</p>
      <p><strong>Currently leading the challenge:</strong></p>
      <ul>${topHtml || "<li>The battle just started — be the first to vote.</li>"}</ul>
      <p>Use your votes wisely this week. Every vote pushes an artist closer to becoming a Full Champion.</p>
      ${goldButton(`${SITE_URL}/discovery`, "Vote Now")}
    `),
  };
}

export function fridayRecapEmail(votesRemaining: number, topArtists: Array<{ name: string; plays: number; votes: number; streak: number }>) {
  const topHtml = topArtists.slice(0, 3).map((a, i) =>
    `<li><strong>#${i + 1} ${escape(a.name)}</strong> — ${a.plays} plays, ${a.votes} votes — <span style="color:#d4af37">${a.streak} day streak</span></li>`
  ).join("");
  return {
    subject: "Weekend voting — who holds their streak? 🔥",
    html: shell(`
      <h1 style="color:#d4af37;font-size:24px;margin:0 0 16px">The week is almost over</h1>
      <p><strong>Current standings:</strong></p>
      <ul>${topHtml || "<li>No streaks yet.</li>"}</ul>
      <p>You have <strong>${votesRemaining}</strong> votes remaining this week. Use them before Monday reset.</p>
      ${goldButton(`${SITE_URL}/discovery`, "Vote Before Reset")}
    `),
  };
}

export function snippetExpiryWarning(artistName: string, daysLeft: number) {
  return {
    subject: `Your snippet expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`,
    html: shell(`
      <h1 style="color:#d4af37;font-size:22px;margin:0 0 16px">Snippet expiring soon</h1>
      <p>Hi ${escape(artistName)},</p>
      <p>Your snippet will be removed from Discovery in <strong>${daysLeft} day${daysLeft === 1 ? "" : "s"}</strong>. Share it on social media now to get one last push of plays and votes.</p>
      ${goldButton(`${SITE_URL}/dashboard`, "View My Snippet")}
    `),
  };
}

export function snippetGoodbyeEmail(artistName: string, plays: number, votes: number) {
  return {
    subject: "Your Lakou Music snippet has retired",
    html: shell(`
      <h1 style="color:#d4af37;font-size:22px;margin:0 0 16px">A great run</h1>
      <p>Hi ${escape(artistName)},</p>
      <p>Your snippet wrapped up its run on Lakou Music with <strong>${plays} plays</strong> and <strong>${votes} votes</strong>.</p>
      <p>Ready to come back stronger? Submit a new snippet from your dashboard.</p>
      ${goldButton(`${SITE_URL}/dashboard`, "Submit a New Snippet")}
    `),
  };
}

export function industryExpiryWarning(artistName: string) {
  return {
    subject: "Your free Industry membership expires in 7 days",
    html: shell(`
      <p>Hi ${escape(artistName)},</p>
      <p>Your free Industry membership from winning the Lakou Music Full Champion prize expires in <strong>7 days</strong>. Upgrade to keep your Industry benefits for $35 per month.</p>
      ${goldButton(`${SITE_URL}/pricing`, "Keep My Industry Membership — $35/mo")}
    `),
  };
}

export function academyInviteEmail(artistName: string) {
  return {
    subject: "Your Full Champion prize — Lakou Music wants to tell your story",
    html: shell(`
      <h1 style="color:#d4af37;font-size:22px;margin:0 0 16px">Lakou Academy Interview</h1>
      <p>Congratulations ${escape(artistName)}.</p>
      <p>As part of your Full Champion prize you are invited to record a Lakou Academy interview. Your story, your music, and your journey will be permanently featured on Haiti's professional music network — seen by labels, managers, promoters and fans forever.</p>
      <p>Click below to request your interview slot and our team will be in touch within 48 hours.</p>
      ${goldButton(`${SITE_URL}/dashboard?claim_interview=1`, "Claim My Interview Slot")}
    `),
  };
}

function escape(s: string) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string)
  );
}
