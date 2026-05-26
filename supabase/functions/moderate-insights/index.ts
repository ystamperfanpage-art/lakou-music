import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.4';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const openaiApiKey = Deno.env.get('OPENAI_API_KEY')!;

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

interface ModerationRequest {
  insight_id: string;
  action: 'approve' | 'reject' | 'hide';
  reason?: string;
  reviewed_by?: string;
}

async function moderateContent(text: string): Promise<{
  flagged: boolean;
  categories: Record<string, boolean>;
}> {
  try {
    const response = await fetch('https://api.openai.com/v1/moderations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiApiKey}`,
      },
      body: JSON.stringify({
        input: text,
        model: 'text-moderation-latest',
      }),
    });

    if (!response.ok) {
      console.error('Moderation API error');
      return { flagged: false, categories: {} };
    }

    const data = await response.json();
    const result = data.results?.[0];

    return {
      flagged: result?.flagged || false,
      categories: result?.categories || {},
    };
  } catch (error) {
    console.error('Error moderating content:', error);
    return { flagged: false, categories: {} };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('OK', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    const { insight_id, action, reason, reviewed_by } = (await req.json()) as ModerationRequest;

    if (!insight_id || !action) {
      return new Response('Missing required fields', { status: 400 });
    }

    // Get insight
    const { data: insight, error: insightError } = await supabase
      .from('engagement_insights')
      .select('summary, moderation_status')
      .eq('id', insight_id)
      .single();

    if (insightError || !insight) {
      return new Response('Insight not found', { status: 404 });
    }

    let moderationStatus = action === 'approve' ? 'approved' : action === 'hide' ? 'hidden' : 'rejected';

    // Auto-moderate if needed
    if (action === 'approve') {
      const modResult = await moderateContent(insight.summary);
      if (modResult.flagged) {
        moderationStatus = 'hidden';
        const { error: auditError } = await supabase.from('moderation_audits').insert({
          insight_id,
          action: 'auto_flagged',
          reason: 'Content flagged by OpenAI moderation API',
          flagged_content: insight.summary.substring(0, 200),
          reviewed_by,
        });

        if (auditError) {
          console.error('Error logging auto-flag:', auditError);
        }

        return new Response(
          JSON.stringify({
            success: true,
            message: 'Insight auto-flagged due to content policy violation',
            status: 'hidden',
          }),
          {
            headers: { 'Content-Type': 'application/json' },
            status: 200,
          }
        );
      }
    }

    // Update moderation status
    const { error: updateError } = await supabase
      .from('engagement_insights')
      .update({
        moderation_status: moderationStatus,
        moderation_notes: reason,
        moderated_by: reviewed_by,
        moderated_at: new Date().toISOString(),
      })
      .eq('id', insight_id);

    if (updateError) {
      return new Response('Failed to update moderation status', { status: 500 });
    }

    // Log to audit table
    const { error: auditError } = await supabase.from('moderation_audits').insert({
      insight_id,
      action:
        action === 'approve'
          ? 'approved'
          : action === 'hide'
            ? 'hidden'
            : 'rejected',
      reason,
      reviewed_by,
    });

    if (auditError) {
      console.error('Error logging audit:', auditError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        status: moderationStatus,
      }),
      {
        headers: { 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error in moderate-insights:', error);
    return new Response('Internal server error', { status: 500 });
  }
});
