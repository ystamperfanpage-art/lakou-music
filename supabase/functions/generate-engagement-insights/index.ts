import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.4';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const openaiApiKey = Deno.env.get('OPENAI_API_KEY')!;

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

interface InsightGenerationRequest {
  snippet_id: string;
  artist_id: string;
}

async function generateInsights(params: {
  artistName: string;
  trackTitle: string;
  totalPlays: number;
  totalVotes: number;
  uniqueVoters: number;
  reactions: Record<string, number>;
  genre: string;
  moodTags: string[];
}): Promise<{
  summary: string;
  keyThemes: string[];
  sentimentScore: number;
  engagementLevel: 'low' | 'medium' | 'high';
} | null> {
  const reactionsText = Object.entries(params.reactions)
    .filter(([_, count]) => count > 0)
    .map(([type, count]) => `${count} ${type}`)
    .join(', ');

  const prompt = `You are a music industry analyst. Analyze this artist's track engagement and provide a brief, insightful summary about what resonates with their audience.

Track: "${params.trackTitle}" by ${params.artistName}
Genre: ${params.genre}
Mood Tags: ${params.moodTags.join(', ')}
Engagement Metrics:
- Total Plays: ${params.totalPlays}
- Total Votes: ${params.totalVotes}
- Unique Voters: ${params.uniqueVoters}
- Fan Reactions: ${reactionsText || 'no reactions'}

Provide your analysis in this exact JSON format:
{
  "summary": "2-3 sentences about what fans respond to in this track",
  "keyThemes": ["theme1", "theme2", "theme3"],
  "sentimentScore": 0.5,
  "engagementLevel": "medium"
}

Key requirements:
- Summary should be actionable insights for the artist
- Sentiment score: -1 (negative) to 1 (positive)
- Engagement level: "low" (< 10 votes), "medium" (10-100), or "high" (>100)
- Return ONLY valid JSON, no other text`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiApiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4-turbo',
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('OpenAI API error:', error);
      return null;
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      return null;
    }

    return JSON.parse(content);
  } catch (error) {
    console.error('Error generating insights:', error);
    return null;
  }
}

async function getEngagementStats(snippetId: string): Promise<{
  totalPlays: number;
  totalVotes: number;
  uniqueVoters: number;
  reactions: Record<string, number>;
}> {
  const [playsResponse, votesResponse, reactionsResponse] = await Promise.all([
    supabase.from('snippet_plays').select('id').eq('snippet_id', snippetId),
    supabase
      .from('snippet_votes')
      .select('id, voter_user_id')
      .eq('snippet_id', snippetId),
    supabase
      .from('engagement_reactions')
      .select('reaction_type')
      .eq('snippet_id', snippetId),
  ]);

  const reactions: Record<string, number> = {
    loved: 0,
    liked: 0,
    interesting: 0,
    collaborative_interest: 0,
    skillful: 0,
  };

  (reactionsResponse.data || []).forEach((r) => {
    if (r.reaction_type in reactions) {
      reactions[r.reaction_type]++;
    }
  });

  const uniqueVoters = new Set(
    (votesResponse.data || []).map((v) => v.voter_user_id)
  ).size;

  return {
    totalPlays: playsResponse.data?.length || 0,
    totalVotes: votesResponse.data?.length || 0,
    uniqueVoters,
    reactions,
  };
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    const { snippet_id, artist_id } = (await req.json()) as InsightGenerationRequest;

    if (!snippet_id || !artist_id) {
      return new Response('Missing required fields', { status: 400 });
    }

    // Get snippet details
    const { data: snippet, error: snippetError } = await supabase
      .from('snippets')
      .select('artist_name, track_title, genre, mood_tags')
      .eq('id', snippet_id)
      .single();

    if (snippetError || !snippet) {
      return new Response('Snippet not found', { status: 404 });
    }

    // Get engagement stats
    const stats = await getEngagementStats(snippet_id);

    // Generate insights
    const insights = await generateInsights({
      artistName: snippet.artist_name,
      trackTitle: snippet.track_title,
      genre: snippet.genre,
      moodTags: snippet.mood_tags || [],
      ...stats,
    });

    if (!insights) {
      return new Response('Failed to generate insights', { status: 500 });
    }

    // Save insights to database
    const { error: insertError } = await supabase.from('engagement_insights').insert({
      snippet_id,
      artist_id,
      summary: insights.summary,
      key_themes: insights.keyThemes,
      sentiment_score: insights.sentimentScore,
      engagement_level: insights.engagementLevel,
      total_engagements:
        stats.totalPlays +
        stats.totalVotes +
        Object.values(stats.reactions).reduce((a, b) => a + b, 0),
      total_plays: stats.totalPlays,
      total_votes: stats.totalVotes,
      unique_voters: stats.uniqueVoters,
      moderation_status: 'pending',
      ai_model: 'gpt-4-turbo',
    });

    if (insertError) {
      console.error('Error saving insights:', insertError);
      return new Response('Failed to save insights', { status: 500 });
    }

    return new Response(
      JSON.stringify({
        success: true,
        summary: insights.summary,
        keyThemes: insights.keyThemes,
      }),
      {
        headers: { 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error in generate-engagement-insights:', error);
    return new Response('Internal server error', { status: 500 });
  }
});
