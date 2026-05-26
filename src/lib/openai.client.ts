const OPENAI_API_KEY = process.env.VITE_OPENAI_API_KEY || '';
const OPENAI_API_BASE = 'https://api.openai.com/v1';

export interface ContentModerationResult {
  flagged: boolean;
  categories: {
    sexual: boolean;
    hate: boolean;
    harassment: boolean;
    self_harm: boolean;
    sexual_minors: boolean;
    violence: boolean;
    violence_graphic: boolean;
  };
  category_scores: {
    sexual: number;
    hate: number;
    harassment: number;
    self_harm: number;
    sexual_minors: number;
    violence: number;
    violence_graphic: number;
  };
}

export interface InsightGenerationParams {
  artistName: string;
  trackTitle: string;
  totalPlays: number;
  totalVotes: number;
  uniqueVoters: number;
  reactions: Record<string, number>;
  genre: string;
  moodTags: string[];
}

/**
 * Generate AI-powered engagement insights using OpenAI API
 */
export async function generateEngagementInsights(
  params: InsightGenerationParams
): Promise<{
  summary: string;
  keyThemes: string[];
  sentimentScore: number;
  engagementLevel: 'low' | 'medium' | 'high';
} | null> {
  if (!OPENAI_API_KEY) {
    console.warn('OpenAI API key not configured');
    return null;
  }

  try {
    const reactionsText = Object.entries(params.reactions)
      .filter(([_, count]) => count > 0)
      .map(([type, count]) => `${count} ${type}`)
      .join(', ');

    const engagementContext = {
      artistName: params.artistName,
      trackTitle: params.trackTitle,
      plays: params.totalPlays,
      votes: params.totalVotes,
      uniqueVoters: params.uniqueVoters,
      reactions: reactionsText || 'no reactions',
      genre: params.genre,
      moods: params.moodTags.join(', '),
    };

    const prompt = `You are a music industry analyst. Analyze this artist's track engagement and provide a brief, insightful summary about what resonates with their audience.

Track: "${engagementContext.trackTitle}" by ${engagementContext.artistName}
Genre: ${engagementContext.genre}
Mood Tags: ${engagementContext.moods}
Engagement Metrics:
- Total Plays: ${engagementContext.plays}
- Total Votes: ${engagementContext.votes}
- Unique Voters: ${engagementContext.uniqueVoters}
- Fan Reactions: ${engagementContext.reactions}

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

    const response = await fetch(`${OPENAI_API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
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

    if (!data.choices || !data.choices[0]?.message?.content) {
      console.error('Unexpected OpenAI response format');
      return null;
    }

    const content = data.choices[0].message.content;
    const result = JSON.parse(content);

    return {
      summary: result.summary,
      keyThemes: result.keyThemes || [],
      sentimentScore: result.sentimentScore || 0,
      engagementLevel: result.engagementLevel || 'medium',
    };
  } catch (error) {
    console.error('Error generating insights:', error);
    return null;
  }
}

/**
 * Moderate content using OpenAI moderation API
 */
export async function moderateContent(text: string): Promise<ContentModerationResult | null> {
  if (!OPENAI_API_KEY) {
    console.warn('OpenAI API key not configured');
    return null;
  }

  try {
    const response = await fetch(`${OPENAI_API_BASE}/moderations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        input: text,
        model: 'text-moderation-latest',
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('OpenAI moderation API error:', error);
      return null;
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      console.error('Unexpected moderation response format');
      return null;
    }

    return data.results[0];
  } catch (error) {
    console.error('Error moderating content:', error);
    return null;
  }
}

/**
 * Check if content should be flagged for moderation
 */
export async function shouldFlagContent(text: string): Promise<{
  flagged: boolean;
  reason?: string;
}> {
  const result = await moderateContent(text);

  if (!result) {
    return { flagged: false };
  }

  if (result.flagged) {
    const flaggedCategories = Object.entries(result.categories)
      .filter(([_, flag]) => flag)
      .map(([category]) => category)
      .join(', ');

    return {
      flagged: true,
      reason: `Content violates policy: ${flaggedCategories}`,
    };
  }

  return { flagged: false };
}
