import { useState, useEffect } from 'react';
import { getArtistInsights, EngagementInsight } from '~/lib/insights.functions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import { Loader2 } from 'lucide-react';

interface Props {
  artistId: string;
  artistName: string;
}

export function ArtistEngagementDashboard({ artistId, artistName }: Props) {
  const [insights, setInsights] = useState<EngagementInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInsight, setSelectedInsight] = useState<EngagementInsight | null>(null);

  useEffect(() => {
    async function loadInsights() {
      const data = await getArtistInsights(artistId);
      setInsights(data);
      if (data.length > 0) {
        setSelectedInsight(data[0]);
      }
      setLoading(false);
    }

    loadInsights();
  }, [artistId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (insights.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Engagement Insights</CardTitle>
          <CardDescription>No insights available yet</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Insights will appear here once your tracks receive engagement from fans.
          </p>
        </CardContent>
      </Card>
    );
  }

  const summaryStats = {
    totalPlays: insights.reduce((sum, i) => sum + i.total_plays, 0),
    totalVotes: insights.reduce((sum, i) => sum + i.total_votes, 0),
    totalEngagements: insights.reduce((sum, i) => sum + i.total_engagements, 0),
    avgSentiment:
      insights.reduce((sum, i) => sum + i.sentiment_score, 0) / insights.length,
  };

  return (
    <div className="space-y-6 w-full">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Plays</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{summaryStats.totalPlays}</p>
            <p className="text-xs text-muted-foreground mt-1">Across all tracks</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Votes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{summaryStats.totalVotes}</p>
            <p className="text-xs text-muted-foreground mt-1">Fan votes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Engagement</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{summaryStats.totalEngagements}</p>
            <p className="text-xs text-muted-foreground mt-1">All interactions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Avg. Sentiment</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{summaryStats.avgSentiment.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground mt-1">From -1 to +1</p>
          </CardContent>
        </Card>
      </div>

      {/* Insights List & Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Insights List */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Track Insights</CardTitle>
              <CardDescription>{insights.length} insights available</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-96 overflow-y-auto">
              {insights.map((insight, idx) => (
                <button
                  key={insight.id}
                  onClick={() => setSelectedInsight(insight)}
                  className={`w-full text-left p-3 rounded-lg border-2 transition-colors ${
                    selectedInsight?.id === insight.id
                      ? 'border-primary bg-primary/5'
                      : 'border-transparent hover:bg-muted'
                  }`}
                >
                  <p className="font-medium text-sm truncate">Track {idx + 1}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {insight.total_plays}  {insight.total_votes} votesplays 
                  </p>
                  <div className="mt-2">
                    <Badge variant={insight.engagement_level === 'high' ? 'default' : 'secondary'}>
                      {insight.engagement_level}
                    </Badge>
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Detailed Insight View */}
        {selectedInsight && (
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>AI-Generated Insight</CardTitle>
                    <CardDescription>Based on fan engagement data</CardDescription>
                  </div>
                  <Badge className="ml-2">{selectedInsight.engagement_level}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Summary */}
                <div>
                  <p className="font-semibold text-sm mb-2">What fans respond to:</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {selectedInsight.summary}
                  </p>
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

                {/* Sentiment Score */}
                <div className="bg-muted p-3 rounded-lg">
                  <p className="text-sm font-semibold mb-1">Fan Sentiment</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-background rounded h-2 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-red-500 via-yellow-500 to-green-500 h-full"
                        style={{
                          width: `${((selectedInsight.sentiment_score + 1) / 2) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium">
                      {selectedInsight.sentiment_score > 0 ? '+' : ''}
                      {selectedInsight.sentiment_score.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Engagement Metrics */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-muted p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">Total Plays</p>
                    <p className="text-xl font-bold">{selectedInsight.total_plays}</p>
                  </div>
                  <div className="bg-muted p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">Votes</p>
                    <p className="text-xl font-bold">{selectedInsight.total_votes}</p>
                  </div>
                  <div className="bg-muted p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">Unique Voters</p>
                    <p className="text-xl font-bold">{selectedInsight.unique_voters}</p>
                  </div>
                  <div className="bg-muted p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">Total Engagement</p>
                    <p className="text-xl font-bold">{selectedInsight.total_engagements}</p>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground mt-4">
                  Generated {new Date(selectedInsight.created_at).toLocaleDateString()}
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
