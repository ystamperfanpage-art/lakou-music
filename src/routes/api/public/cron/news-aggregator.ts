import { createFileRoute } from '@tanstack/react-router';
import { supabaseAdmin } from '@/integrations/supabase/client.server';

// RSS feed sources for music industry news
const NEWS_FEEDS = [
  { url: 'https://pitchfork.com/feed/rss.xml', source: 'pitchfork', priority: 1 },
  { url: 'https://www.stereogum.com/feed', source: 'stereogum', priority: 1 },
  { url: 'https://hiphopdx.com/feed/', source: 'hiphopdx', priority: 0.9 },
  { url: 'https://www.theverge.com/rss/culture.xml', source: 'theverge', priority: 0.7 },
  // Add Haitian music sources
  { url: 'https://twitter.com/search?q=haitian%20music&lang=en', source: 'twitter', priority: 0.8 },
];

// Music categories we care about
const MUSIC_KEYWORDS = [
  'kompa',
  'rabdday',
  'rabok',
  'rap kreyol',
  'haitian',
  'haiti',
  'music',
  'gospel',
  'zouk',
  'afrobeats',
  'artist',
  'album',
  'producer',
];

interface NewsItem {
  title: string;
  description?: string;
  link: string;
  pubDate?: string;
  image?: string;
}

/**
 * Parse XML/RSS feed (simplified parser)
 * In production, use a proper library like 'xml2js' or 'feed-parser'
 */
async function parseFeed(url: string): Promise<NewsItem[]> {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Lakou Music Bot/1.0' },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      console.warn(`Failed to fetch feed: ${url} (${response.status})`);
      return [];
    }

    const text = await response.text();
    const items: NewsItem[] = [];

    // Simple regex-based parsing (for production, use xml-parser library)
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let match;

    while ((match = itemRegex.exec(text)) !== null) {
      const itemXml = match[1];
      const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/.exec(itemXml);
      const linkMatch = /<link[^>]*>([\s\S]*?)<\/link>/.exec(itemXml);
      const descMatch = /<description[^>]*>([\s\S]*?)<\/description>/.exec(itemXml);
      const pubDateMatch = /<pubDate[^>]*>([\s\S]*?)<\/pubDate>/.exec(itemXml);

      if (titleMatch && linkMatch) {
        items.push({
          title: titleMatch[1].replace(/<[^>]*>/g, '').trim(),
          description: descMatch ? descMatch[1].replace(/<[^>]*>/g, '').slice(0, 200) : '',
          link: linkMatch[1].trim(),
          pubDate: pubDateMatch ? pubDateMatch[1] : new Date().toISOString(),
        });
      }
    }

    return items;
  } catch (e) {
    console.error(`Error parsing feed ${url}:`, e);
    return [];
  }
}

/**
 * Check if news item is relevant to Haitian music
 */
function isRelevant(title: string, description: string = ''): number {
  const text = `${title} ${description}`.toLowerCase();
  let score = 0;

  for (const keyword of MUSIC_KEYWORDS) {
    if (text.includes(keyword)) {
      score += 0.1;
    }
  }

  // Boost Haitian music keywords
  if (text.includes('haitian') || text.includes('haiti') || text.includes('kompa')) {
    score += 0.5;
  }

  return Math.min(score, 1.0); // Cap at 1.0
}

/**
 * Detect news category based on content
 */
function detectCategory(title: string, description: string = ''): string {
  const text = `${title} ${description}`.toLowerCase();

  if (text.includes('kompa')) return 'kompa';
  if (text.includes('rabdday') || text.includes('rabok')) return 'rabok';
  if (text.includes('rap kreyol')) return 'rap_kreyol';
  if (text.includes('gospel')) return 'gospel';
  if (text.includes('zouk')) return 'zouk';
  if (text.includes('afro')) return 'afro';

  return 'general';
}

/**
 * Main aggregation job
 */
async function aggregateNews() {
  console.log('[News Aggregator] Starting news aggregation...');
  const db = supabaseAdmin;
  let inserted = 0;
  let skipped = 0;

  try {
    // Fetch all feeds in parallel
    const feedPromises = NEWS_FEEDS.map(async (feed) => {
      const items = await parseFeed(feed.url);
      return items.map((item) => ({
        ...item,
        source: feed.source,
        priority: feed.priority,
      }));
    });

    const allItems = (await Promise.all(feedPromises)).flat();
    console.log(`[News Aggregator] Fetched ${allItems.length} items from feeds`);

    // Filter and process items
    for (const item of allItems) {
      try {
        const relevanceScore = isRelevant(item.title, item.description);

        // Skip low-relevance items
        if (relevanceScore < 0.2) {
          skipped++;
          continue;
        }

        const category = detectCategory(item.title, item.description);
        const publishedAt = item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString();

        // Check for duplicates by URL
        const { data: existing } = await db
          .from('industry_news')
          .select('id')
          .eq('source', item.source)
          .eq('source_url', item.link)
          .maybeSingle();

        if (existing) {
          skipped++;
          continue;
        }

        // Insert news item
        const { error } = await db.from('industry_news').insert({
          title: item.title,
          description: item.description,
          source: item.source,
          source_url: item.link,
          category,
          published_at: publishedAt,
          relevance_score: relevanceScore,
          image_url: item.image,
        });

        if (error) {
          console.error(`Failed to insert news item: ${error.message}`);
        } else {
          inserted++;
        }
      } catch (e) {
        console.error(`Error processing news item: ${(e as Error).message}`);
      }
    }

    console.log(`[News Aggregator] Inserted ${inserted} items, skipped ${skipped} duplicates/irrelevant`);

    // Cleanup old news (older than 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { error: cleanupError } = await db
      .from('industry_news')
      .delete()
      .lt('published_at', thirtyDaysAgo);

    if (cleanupError) {
      console.error(`Cleanup error: ${cleanupError.message}`);
    }

    return { success: true, inserted, skipped };
  } catch (e) {
    console.error('[News Aggregator] Error:', e);
    return { success: false, error: (e as Error).message };
  }
}

// Verify cron auth
function verifyCronAuth(request: Request): boolean {
  const authHeader = request.headers.get('authorization');
  const expectedKey = process.env.CRON_SECRET;

  if (!expectedKey) {
    console.warn('[Cron] CRON_SECRET not configured');
    return false;
  }

  return authHeader === `Bearer ${expectedKey}`;
}

export const Route = createFileRoute('/api/public/cron/news-aggregator')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!verifyCronAuth(request)) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        try {
          const result = await aggregateNews();
          return Response.json(result);
        } catch (e) {
          console.error('[News Aggregator] Handler error:', e);
          return Response.json({ error: (e as Error).message }, { status: 500 });
        }
      },
    },
  },
});
