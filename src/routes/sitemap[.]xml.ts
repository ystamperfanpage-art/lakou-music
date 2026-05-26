import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

const BASE_URL = "https://lakoumusic.com";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
  lastmod?: string;
}

const STATIC_ENTRIES: SitemapEntry[] = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/discovery", changefreq: "daily", priority: "0.9" },
  { path: "/directory", changefreq: "weekly", priority: "0.8" },
  { path: "/champions", changefreq: "weekly", priority: "0.8" },
  { path: "/events", changefreq: "daily", priority: "0.8" },
  { path: "/leaderboard", changefreq: "daily", priority: "0.7" },
  { path: "/academy", changefreq: "weekly", priority: "0.7" },
  { path: "/marketplace", changefreq: "weekly", priority: "0.7" },
  { path: "/jobs", changefreq: "weekly", priority: "0.7" },
  { path: "/distribution", changefreq: "monthly", priority: "0.6" },
  { path: "/industry-gaps", changefreq: "monthly", priority: "0.6" },
  { path: "/gaps", changefreq: "monthly", priority: "0.6" },
  { path: "/pricing", changefreq: "monthly", priority: "0.6" },
  { path: "/advertise", changefreq: "monthly", priority: "0.5" },
  { path: "/list-yourself", changefreq: "monthly", priority: "0.5" },
  { path: "/get-verified", changefreq: "monthly", priority: "0.5" },
  { path: "/login", changefreq: "yearly", priority: "0.3" },
  { path: "/privacy-policy", changefreq: "yearly", priority: "0.3" },
  { path: "/terms-of-service", changefreq: "yearly", priority: "0.3" },
];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const entries: SitemapEntry[] = [...STATIC_ENTRIES];

        try {
          const supabase = createClient(
            process.env.SUPABASE_URL!,
            process.env.SUPABASE_PUBLISHABLE_KEY!,
          );

          const [{ data: snippets }, { data: events }] = await Promise.all([
            supabase
              .from("snippets")
              .select("artist_slug, updated_at")
              .in("status", ["approved", "kept"])
              .not("artist_slug", "is", null),
            supabase
              .from("events")
              .select("id, updated_at")
              .eq("status", "live"),
          ]);

          for (const s of snippets ?? []) {
            if (!s.artist_slug) continue;
            entries.push({
              path: `/discovery/${s.artist_slug}`,
              changefreq: "weekly",
              priority: "0.6",
              lastmod: s.updated_at ?? undefined,
            });
          }
          for (const e of events ?? []) {
            entries.push({
              path: `/events/${e.id}`,
              changefreq: "weekly",
              priority: "0.5",
              lastmod: e.updated_at ?? undefined,
            });
          }
        } catch {
          // Fall back to static entries if DB is unreachable.
        }

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            e.lastmod ? `    <lastmod>${new Date(e.lastmod).toISOString()}</lastmod>` : null,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
