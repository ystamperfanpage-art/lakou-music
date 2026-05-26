// Public-facing server functions for Hall of Fame, featured artist, Academy claim.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function publicAnon() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!);
}

export const listChampions = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicAnon();
  const { data, error } = await sb
    .from("champions")
    .select("id, user_id, snippet_id, artist_name, artist_slug, genre, city, photo_url, snippet_mp3_url, total_plays, total_votes, survival_score, days_survived, milestone, achieved_at")
    .order("achieved_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  const fullChampions = (data ?? []).filter((c: any) => c.milestone === "full_champion");
  const fourteenDay = (data ?? []).filter((c: any) => c.milestone === "14_day");
  return { fullChampions, fourteenDay };
});

export const getActiveFeaturedArtist = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicAnon();
  const { data, error } = await sb.rpc("get_active_featured_artist");
  if (error) throw new Error(error.message);
  return (data?.[0] ?? null) as null | {
    user_id: string;
    snippet_id: string | null;
    artist_name: string;
    genre: string | null;
    city: string | null;
    photo_url: string | null;
    snippet_mp3_url: string | null;
    artist_slug: string | null;
    badge_label: string;
    end_date: string;
  };
});

export const claimAcademyInterview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { name: string; email: string }) =>
    z.object({ name: z.string().trim().min(1).max(120), email: z.string().email().max(200) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: result, error } = await supabase.rpc("claim_academy_interview", {
      p_name: data.name,
      p_email: data.email,
    });
    if (error) throw new Error(error.message);
    return result as { ok: boolean; error?: string };
  });
