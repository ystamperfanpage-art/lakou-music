import { useState, useEffect } from 'react';
import { getAllInsightsForModeration, EngagementInsight, updateInsightModeration, getInsightAuditLog } from '~/lib/insights.functions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import { Button } from '~/components/ui/button';
import { Textarea } from '~/components/ui/textarea';
import { Loader2, CheckCircle, XCircle, Eye } from 'lucide-react';

export function AdminModerationPanel() {
  const [insights, setInsights] = useState<EngagementInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'hidden' | 'all'>('pending');
  const [selectedInsight, setSelectedInsight] = useState<EngagementInsight | null>(null);
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  const [auditLog, setAuditLog] = useState<any[]>([]);

  useEffect(() => {
    loadInsights();
  }, [filter]);

  useEffect(() => {
    if (selectedInsight) {
      loadAuditLog(selectedInsight.id);
    }
  }, [selectedInsight]);

  async function loadInsights() {
    setLoading(true);
    const status = filter === 'all' ? undefined : (filter as any);
    const data = await getAllInsightsForModeration(status);
    setInsights(data);
    setLoading(false);
  }

  async function loadAuditLog(insightId: string) {
    const log = await getInsightAuditLog(insightId);
    setAuditLog(log);
  }

  async function handleModeration(action: 'approve' | 'reject' | 'hide') {
    if (!selectedInsight) return;

    setProcessing(true);
    const success = await updateInsightModeration(
      selectedInsight.id,
      action === 'approve' ? 'approved' : action === 'hide' ? 'hidden' : 'rejected',
      notes || undefined,
      undefined
    );

    if (success) {
      setNotes('');
      await loadInsights();
      const updated = insights.find(i => i.id !== selectedInsight.id) || insights[0];
      if (updated) {
        setSelectedInsight(updated);
      }
    }
    setProcessing(false);
  }

  const filteredInsights = filter === 'all' ? insights : insights.filter(i => i.moderation_status === filter);
  const stats = {
    pending: insights.filter(i => i.moderation_status === 'pending').length,
    approved: insights.filter(i => i.moderation_status === 'approved').length,
    rejected: insights.filter(i => i.moderation_status === 'rejected').length,
    hidden: insights.filter(i => i.moderation_status === 'hidden').length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.pending}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{stats.approved}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Rejected</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Hidden</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-yellow-600">{stats.hidden}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['pending', 'approved', 'rejected', 'hidden', 'all'] as const).map((f) => (
          <Button
            key={f}
            variant={filter === f ? 'default' : 'outline'}
            onClick={() => setFilter(f)}
            className="capitalize"
          >
            {f}
          </Button>
        ))}
      </div>

      {/* Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Insights List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Insights</CardTitle>
            <CardDescription>{filteredInsights.length} items</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 max-h-96 overflow-y-auto">
            {filteredInsights.length === 0 ? (
              <p className="text-sm text-muted-foreground">No insights to display</p>
            ) : (
              filteredInsights.map((insight) => (
                <button
                  key={insight.id}
                  onClick={() => setSelectedInsight(insight)}
                  className={`w-full text-left p-3 rounded-lg border-2 transition-colors ${
                    selectedInsight?.id === insight.id
                      ? 'border-primary bg-primary/5'
                      : 'border-transparent hover:bg-muted'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-medium text-sm truncate flex-1">Insight</p>
                    <Badge variant="outline" className="text-xs">
                      {insight.moderation_status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {insight.total_votes}  {insight.total_plays} playsvotes 
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 truncate">
                    {insight.summary.substring(0, 40)}...
                  </p>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* Detail View & Moderation */}
        {selectedInsight && (
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Moderation Review</CardTitle>
                  <Badge>{selectedInsight.moderation_status}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Summary */}
                <div>
                  <p className="font-semibold text-sm mb-2">AI Summary:</p>
                  <p className="text-sm bg-muted p-3 rounded">{selectedInsight.summary}</p>
                </div>

                {/* Key Themes */}
                {selectedInsight.key_themes.length > 0 && (
                  <div>
                    <p className="font-semibold text-sm mb-2">Key Themes:</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedInsight.key_themes.map((theme) => (
                        <Badge key={theme} variant="outline">
                          {theme}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Metrics */}
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="bg-muted p-2 rounded">
                    <p className="text-xs text-muted-foreground">Plays</p>
                    <p className="font-bold">{selectedInsight.total_plays}</p>
                  </div>
                  <div className="bg-muted p-2 rounded">
                    <p className="text-xs text-muted-foreground">Votes</p>
                    <p className="font-bold">{selectedInsight.total_votes}</p>
                  </div>
                  <div className="bg-muted p-2 rounded">
                    <p className="text-xs text-muted-foreground">Sentiment</p>
                    <p className="font-bold">{selectedInsight.sentiment_score.toFixed(2)}</p>
                  </div>
                  <div className="bg-muted p-2 rounded">
                    <p className="text-xs text-muted-foreground">Engagement</p>
                    <p className="font-bold">{selectedInsight.engagement_level}</p>
                  </div>
                </div>

                {/* Moderation Notes */}
                <div>
                  <p className="font-semibold text-sm mb-2">Moderation Notes:</p>
                  <Textarea
                    placeholder="Add notes about this insight..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="text-sm"
                  />
                </div>

                {/* Action Buttons */}
                {selectedInsight.moderation_status === 'pending' && (
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleModeration('approve')}
                      disabled={processing}
                      className="flex-1"
                      variant="default"
                    >
                      {processing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />}
                      Approve
                    </Button>
                    <Button
                      onClick={() => handleModeration('hide')}
                      disabled={processing}
                      className="flex-1"
                      variant="outline"
                    >
                      {processing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Eye className="h-4 w-4 mr-2" />}
                      Hide
                    </Button>
                    <Button
                      onClick={() => handleModeration('reject')}
                      disabled={processing}
                      className="flex-1"
                      variant="destructive"
                    >
                      {processing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <XCircle className="h-4 w-4 mr-2" />}
                      Reject
                    </Button>
                  </div>
                )}

                {selectedInsight.moderation_status !== 'pending' && (
                  <div className="bg-muted p-3 rounded">
                    <p className="text-sm">
                      <span className="font-semibold">Status:</span> {selectedInsight.moderation_status}
                    </p>
                    {selectedInsight.moderated_at && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(selectedInsight.moderated_at).toLocaleString()}
                      </p>
                    )}
                  </div>
                )}

                {/* Audit Log */}
                {auditLog.length > 0 && (
                  <div>
                    <p className="font-semibold text-sm mb-2">Audit Log:</p>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {auditLog.map((entry) => (
                        <div key={entry.id} className="text-xs bg-muted p-2 rounded">
                          <p className="font-medium capitalize">{entry.action}</p>
                          {entry.reason && <p className="text-muted-foreground">{entry.reason}</p>}
                          <p className="text-muted-foreground">
                            {new Date(entry.reviewed_at).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
