import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const inputSchema = z.object({
  email: z.string().trim().email().max(255),
});

const FROM = "Lakou Music <onboarding@resend.dev>";
const SUBJECT = "Welcome to This Week in Haitian Music 🇭🇹";

function welcomeEmailHtml() {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Welcome to Lakou Music</title>
  </head>
  <body style="margin:0;padding:0;background-color:#0f0d0a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#e8e3d8;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0f0d0a;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background-color:#16130e;border:1px solid rgba(212,175,99,0.25);border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:40px 40px 24px 40px;text-align:center;border-bottom:1px solid rgba(212,175,99,0.15);">
                <div style="font-size:11px;letter-spacing:0.25em;text-transform:uppercase;color:#d4af63;font-weight:600;">Lakou Music</div>
                <h1 style="margin:16px 0 0 0;font-size:28px;line-height:1.2;color:#f5efe1;font-weight:700;">
                  Welcome to <span style="color:#d4af63;font-style:italic;">Haitian Music</span>
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 40px 16px 40px;">
                <p style="margin:0 0 18px 0;font-size:16px;line-height:1.65;color:#e8e3d8;">
                  Welcome to <strong style="color:#d4af63;">Lakou Music</strong>. You are now part of Haiti's professional music network.
                </p>
                <p style="margin:0 0 18px 0;font-size:15px;line-height:1.65;color:#c4bfb3;">
                  Every week we send you industry news, new opportunities, featured artists, and events from across the Haitian music world.
                </p>
                <p style="margin:0 0 28px 0;font-size:15px;line-height:1.65;color:#c4bfb3;">
                  Stay tuned for your first issue. In the meantime explore the network at
                  <a href="https://lakoumusic.com" style="color:#d4af63;text-decoration:none;font-weight:600;">lakoumusic.com</a>.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 16px 0;">
                  <tr>
                    <td style="background-color:#d4af63;border-radius:9999px;">
                      <a href="https://lakoumusic.com/directory" style="display:inline-block;padding:14px 28px;font-size:14px;font-weight:600;color:#0f0d0a;text-decoration:none;letter-spacing:0.02em;">
                        Explore the Network →
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 40px 36px 40px;border-top:1px solid rgba(212,175,99,0.15);">
                <p style="margin:0;font-size:13px;line-height:1.6;color:#8a8478;">
                  — The Lakou Music Team
                </p>
                <p style="margin:14px 0 0 0;font-size:11px;line-height:1.5;color:#6a655b;letter-spacing:0.05em;">
                  You're receiving this because you subscribed at lakoumusic.com.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export const subscribeAndWelcome = createServerFn({ method: "POST" })
  .inputValidator((d) => inputSchema.parse(d))
  .handler(async ({ data }) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.error("[newsletter] RESEND_API_KEY missing");
      return { ok: false, sent: false, reason: "missing_key" as const };
    }

    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          from: FROM,
          to: [data.email],
          subject: SUBJECT,
          html: welcomeEmailHtml(),
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error("[newsletter] Resend error:", res.status, errText);
        return { ok: false, sent: false, reason: "send_failed" as const };
      }

      // Fire-and-forget admin notification.
      try {
        const { notifyAdminOfSubmission } = await import("@/lib/email/notify-admin.server");
        await notifyAdminOfSubmission({
          kind: "newsletter signup",
          submittedBy: data.email,
          email: data.email,
          idempotencyKey: `newsletter-admin-${data.email}-${Date.now()}`,
          facts: [{ label: "Email", value: data.email }],
          reviewUrl: "https://lakoumusic.com/admin",
        });
      } catch (e) {
        console.error("newsletter admin notify failed", e);
      }

      return { ok: true, sent: true };
    } catch (err) {
      console.error("[newsletter] Unexpected error:", err);
      return { ok: false, sent: false, reason: "exception" as const };
    }
  });
