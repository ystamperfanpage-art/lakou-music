// Lakou AI: fan-facing chat assistant + weekly poll generator.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";

function admin() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL = "google/gemini-2.5-flash";

async function callAI(messages: Array<{ role: string; content: string }>) {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("LOVABLE_API_KEY missing");
  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, messages }),
  });
  if (!res.ok) {
    const t = await res.text();
    console.error("[lakou-ai] gateway error", res.status, t);
    if (res.status === 429) throw new Error("Lakou AI is busy — please try again in a moment.");
    if (res.status === 402) throw new Error("Lakou AI credits exhausted. Please contact support.");
    throw new Error("Lakou AI is temporarily unavailable.");
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content as string | undefined;
}

async function getContextSnapshot() {
  const sb = admin();
  const { data: snippets } = await sb
    .from("snippets")
    .select("artist_name, artist_slug, genre, location, mood_tags, vote_count, play_count, survival_score, bio_line")
    .in("status", ["approved", "kept", "permanent"])
    .order("survival_score", { ascending: false })
    .limit(40);
  return { snippets: snippets ?? [] };
}

export const lakouAIChat = createServerFn({ method: "POST" })
  .inputValidator((d: { messages: Array<{ role: "user" | "assistant"; content: string }> }) => {
    return z.object({
      messages: z
        .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) }))
        .min(1)
        .max(20),
    }).parse(d);
  })
  .handler(async ({ data }) => {
    const ctx = await getContextSnapshot();
    const artistLines = ctx.snippets
      .map(
        (s: any) =>
          `- ${s.artist_name} (${s.genre || "?"}) — ${s.location || "?"} — votes:${s.vote_count} plays:${s.play_count} score:${s.survival_score} tags:[${(s.mood_tags || []).join(", ")}] slug:${s.artist_slug}`,
      )
      .join("\n");

    const system = `You are Lakou AI, a friendly assistant for Lakou Music — a Haitian music discovery platform. Help fans find trending and new Haitian artists, by genre (Kompa, Rabòday, Afro, Rap Kreyòl, Gospel, Zouk), city, or vibe. Be warm, concise, and reference real artists from the live data below when possible. When recommending an artist, mention their genre and location. Use bullet lists for recs. If you don't know something, say so.

LIVE TRENDING ARTISTS (top by survival_score):
${artistLines || "(no data yet)"}`;

    const content = await callAI([
      { role: "system", content: system },
      ...data.messages,
    ]);
    return { reply: content || "Sorry, I didn't catch that. Try again?" };
  });

// Poll generator (callable from cron or admin)
export const generateWeeklyPoll = createServerFn({ method: "POST" }).handler(async () => {
  const sb = admin();
  const weekStart = new Date();
  const day = weekStart.getUTCDay();
  const diff = (day + 6) % 7; // back to Monday
  weekStart.setUTCDate(weekStart.getUTCDate() - diff);
  const weekStartStr = weekStart.toISOString().slice(0, 10);

  const { data: existing } = await sb.from("polls").select("id").eq("week_start", weekStartStr).maybeSingle();
  if (existing) return { ok: true, poll_id: existing.id, created: false };

  const ctx = await getContextSnapshot();
  const top = ctx.snippets.slice(0, 12).map((s: any) => `${s.artist_name} (${s.genre})`).join(", ");

  const prompt = `Generate ONE fun weekly fan poll for a Haitian music platform. Topic should engage fans (e.g. favorite genre this week, best new artist, dream collab, best city scene). Return strict JSON only, no markdown:
{"question": "...", "options": ["...", "...", "...", "..."]}
Use 3 to 5 options. Keep question under 100 chars. Optionally reference these trending artists: ${top}`;

  const reply = await callAI([
    { role: "system", content: "You output only valid JSON. No commentary." },
    { role: "user", content: prompt },
  ]);

  let parsed: { question: string; options: string[] } | null = null;
  try {
    const cleaned = (reply || "").replace(/```json|```/g, "").trim();
    parsed = JSON.parse(cleaned);
  } catch {
    parsed = { question: "Which Haitian genre are you feeling this week?", options: ["Kompa", "Rabòday", "Afro", "Rap Kreyòl", "Gospel"] };
  }
  if (!parsed || !parsed.question || !Array.isArray(parsed.options) || parsed.options.length < 2) {
    parsed = { question: "Which Haitian genre are you feeling this week?", options: ["Kompa", "Rabòday", "Afro", "Rap Kreyòl", "Gospel"] };
  }

  const { data: inserted, error } = await sb
    .from("polls")
    .insert({ question: parsed.question, options: parsed.options, week_start: weekStartStr, status: "active" })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return { ok: true, poll_id: inserted.id, created: true };
});
