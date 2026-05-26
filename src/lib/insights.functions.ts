import { supabase } from './supabase';

export interface EngagementInsight {
  id: string;
  snippet_id: string;
  artist_id: string;
  summary: string;
  key_themes: string[];
  sentiment_score: number;
  engagement_level: 'low' | 'medium' | 'high';
  total_engagements: number;
  total_plays: number;
  total_votes: number;
  unique_voters: number;
  moderation_status: 'pending' | 'approved' | 'rejected' | 'hidden';
  moderation_notes?: string;
  moderated_by?: string;
  moderated_at?: string;
  ai_model: string;
  created_at: string;
  updated_at: string;
}

export interface EngagementReaction {
  id: string;
  snippet_id: string;
  user_id?: string;
  reaction_type: 'loved' | 'liked' | 'interesting' | 'collaborative_interest' | 'skillful';
  context?: string;
  created_at: string;
}

export interface ModerationAudit {
  id: string;
  insight_id: string;
  action: 'approved' | 'rejected' | 'hidden' | 'unhidden' | 'auto_flagged';
  reason?: string;
  flagged_content?: string;
  reviewed_by?: string;
  reviewed_at: string;
}

// Fetch artist's insights (only approved or pending if admin)
export async function getArtistInsights(
  artistId: string,
  includeAll: boolean = false
): Promise<EngagementInsight[]> {
  let query = supabase
    .from('engagement_insights')
    .select('*')
    .eq('artist_id', artistId);

  if (!includeAll) {
    query = query.eq('moderation_status', 'approved');
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching insights:', error);
    return [];
  }

  return data || [];
}

// Fetch all insights for admin moderation
export async function getAllInsightsForModeration(
  status?: 'pending' | 'approved' | 'rejected' | 'hidden'
): Promise<EngagementInsight[]> {
  let query = supabase
    .from('engagement_insights')
    .select('*');

  if (status) {
    query = query.eq('moderation_status', status);
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching insights for moderation:', error);
    return [];
  }

  return data || [];
}

// Get single insight
export async function getInsight(insightId: string): Promise<EngagementInsight | null> {
  const { data, error } = await supabase
    .from('engagement_insights')
    .select('*')
    .eq('id', insightId)
    .single();

  if (error) {
    console.error('Error fetching insight:', error);
    return null;
  }

  return data;
}

// Update moderation status
export async function updateInsightModeration(
  insightId: string,
  status: 'approved' | 'rejected' | 'hidden',
  notes?: string,
  userId?: string
): Promise<boolean> {
  const { error } = await supabase
    .from('engagement_insights')
    .update({
      moderation_status: status,
      moderation_notes: notes,
      moderated_by: userId,
      moderated_at: new Date().toISOString(),
    })
    .eq('id', insightId);

  if (error) {
    console.error('Error updating moderation status:', error);
    return false;
  }

  // Log to audit table
  await supabase
    .from('moderation_audits')
    .insert({
      insight_id: insightId,
      action: status,
      reason: notes,
      reviewed_by: userId,
    });

  return true;
}

// Get moderation audit log for insight
export async function getInsightAuditLog(insightId: string): Promise<ModerationAudit[]> {
  const { data, error } = await supabase
    .from('moderation_audits')
    .select('*')
    .eq('insight_id', insightId)
    .order('reviewed_at', { ascending: false });

  if (error) {
    console.error('Error fetching audit log:', error);
    return [];
  }

  return data || [];
}

// Add engagement reaction
export async function addEngagementReaction(
  snippetId: string,
  reactionType: 'loved' | 'liked' | 'interesting' | 'collaborative_interest' | 'skillful',
  userId?: string,
  context?: string
): Promise<boolean> {
  const { error } = await supabase
    .from('engagement_reactions')
    .insert({
      snippet_id: snippetId,
      user_id: userId,
      reaction_type: reactionType,
      context: context,
    });

  if (error) {
    console.error('Error adding reaction:', error);
    return false;
  }

  return true;
}

// Get reactions for snippet
export async function getSnippetReactions(snippetId: string): Promise<EngagementReaction[]> {
  const { data, error } = await supabase
    .from('engagement_reactions')
    .select('*')
    .eq('snippet_id', snippetId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching reactions:', error);
    return [];
  }

  return data || [];
}

// Get reaction summary for snippet
export async function getReactionSummary(snippetId: string): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from('engagement_reactions')
    .select('reaction_type')
    .eq('snippet_id', snippetId);

  if (error) {
    console.error('Error fetching reaction summary:', error);
    return {};
  }

  const summary: Record<string, number> = {
    loved: 0,
    liked: 0,
    interesting: 0,
    collaborative_interest: 0,
    skillful: 0,
  };

  (data || []).forEach((reaction) => {
    if (reaction.reaction_type in summary) {
      summary[reaction.reaction_type]++;
    }
  });

  return summary;
}

// Clear expired cache entries
export async function clearExpiredCache(): Promise<boolean> {
  const { error } = await supabase
    .from('engagement_cache')
    .delete()
    .lt('cache_expires_at', new Date().toISOString());

  if (error) {
    console.error('Error clearing cache:', error);
    return false;
  }

  return true;
}

// Get cache for snippet
export async function getCachedEngagementData(snippetId: string): Promise<any | null> {
  const { data, error } = await supabase
    .from('engagement_cache')
    .select('cached_data')
    .eq('snippet_id', snippetId)
    .gt('cache_expires_at', new Date().toISOString())
    .single();

  if (error) {
    return null;
  }

  return data?.cached_data || null;
}

// Set cache for snippet
export async function setCachedEngagementData(
  snippetId: string,
  data: any,
  expiresInHours: number = 24
): Promise<boolean> {
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + expiresInHours);

  const { error } = await supabase
    .from('engagement_cache')
    .upsert(
      {
        snippet_id: snippetId,
        cached_data: data,
        cache_expires_at: expiresAt.toISOString(),
      },
      { onConflict: 'snippet_id' }
    );

  if (error) {
    console.error('Error setting cache:', error);
    return false;
  }

  return true;
}

// Get engagement stats for a snippet
export async function getSnippetEngagementStats(snippetId: string): Promise<{
  plays: number;
  votes: number;
  unique_voters: number;
  reactions: Record<string, number>;
}> {
  // Get votes
  const { data: votes, error: votesError } = await supabase
    .from('snippet_votes')
    .select('id, voter_user_id')
    .eq('snippet_id', snippetId);

  // Get plays
  const { data: plays, error: playsError } = await supabase
    .from('snippet_plays')
    .select('id')
    .eq('snippet_id', snippetId);

  // Get reactions
  const reactions = await getReactionSummary(snippetId);

  if (votesError || playsError) {
    console.error('Error fetching engagement stats:', votesError || playsError);
  }

  const uniqueVoters = new Set((votes || []).map(v => v.voter_user_id)).size;

  return {
    plays: plays?.length || 0,
    votes: votes?.length || 0,
    unique_voters: uniqueVoters,
    reactions: reactions,
  };
}
