import { supabase } from './supabase';

export async function generateInsightsForSnippet(
  snippetId: string,
  artistId: string
): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch('/api/generate-engagement-insights', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token || ''}`,
      },
      body: JSON.stringify({
        snippet_id: snippetId,
        artist_id: artistId,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Error generating insights:', error);
      return { success: false, message: 'Failed to generate insights' };
    }

    const data = await response.json();
    return { success: true, message: 'Insights generated successfully' };
  } catch (error) {
    console.error('Error calling generate insights:', error);
    return { success: false, message: 'Error generating insights' };
  }
}

export async function moderateInsight(
  insightId: string,
  action: 'approve' | 'reject' | 'hide',
  reason?: string
): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch('/api/moderate-insights', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token || ''}`,
      },
      body: JSON.stringify({
        insight_id: insightId,
        action,
        reason,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Error moderating insight:', error);
      return { success: false, message: 'Failed to moderate insight' };
    }

    const data = await response.json();
    return { success: true, message: 'Insight moderated successfully' };
  } catch (error) {
    console.error('Error calling moderate insights:', error);
    return { success: false, message: 'Error moderating insight' };
  }
}
