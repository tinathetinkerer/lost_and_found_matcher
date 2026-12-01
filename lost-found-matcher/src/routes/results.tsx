import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Search, MapPin, Tag, Info, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { getLostItemById, findAllMatches, updateItemStatus, MatchResult, FoundItem, LostItem } from "@/lib/lost-found-api";

export const Route = createFileRoute("/results/$id")({
  component: ResultsPage,
  loader: async ({ params }) => {
    const item = await getLostItemById(params.id);
    return { item };
  },
  head: () => ({
    meta: [
      { title: "Match Results - Lost and Found Matcher" },
      { name: "description", content: "View AI-generated matches for your lost item" },
    ],
  }),
});

function ResultsPage() {
  const { item: initialItem } = Route.useLoaderData();
  const [item, setItem] = useState<LostItem>(initialItem);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        setLoading(true);
        setError(null);
        const results = await findAllMatches(item.id);
        setMatches(results);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch matches");
      } finally {
        setLoading(false);
      }
    };

    fetchMatches();
  }, [item.id]);

  const handleClaim = async (itemId: string) => {
    try {
      await updateItemStatus(itemId, "claimed");
      setItem((prev) => ({ ...prev, status: "claimed" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const handleUnclaim = async (itemId: string) => {
    try {
      await updateItemStatus(itemId, "unclaimed");
      setItem((prev) => ({ ...prev, status: "unclaimed" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const getMatchBadge = (score: number) => {
    if (score >= 0.8) return <Badge className="bg-green-500 hover:bg-green-600">Excellent Match</Badge>;
    if (score >= 0.6) return <Badge className="bg-blue-500 hover:bg-blue-600">Good Match</Badge>;
    if (score >= 0.4) return <Badge className="bg-yellow-500 hover:bg-yellow-600">Possible Match</Badge>;
    return <Badge className="bg-gray-500 hover:bg-gray-600">Low Confidence</Badge>;
  };

  return (
    <div className="min-h-screen bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Match Results
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            AI has analyzed your lost item and found potential matches
          </p>
        </div>

        {error && (
          <div className="mb-6">
            <AlertCircle className="h-6 w-6 text-destructive" />
            <p className="text-destructive mt-2">{error}</p>
          </div>
        )}

        {/* Lost Item Summary */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Your Lost Item</CardTitle>
            <CardDescription>
              {item.status === "claimed" ? "This item has been claimed" : "Waiting for matches..."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-xl font-semibold">{item.name}</h3>
                  {item.status === "claimed" && (
                    <Badge className="bg-green-500 hover:bg-green-600">Claimed</Badge>
                  )}
                </div>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>Location: {item.location}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Tag className="h-4 w-4 text-muted-foreground" />
                <span>Category: {item.category}</span>
              </div>
            </div>

            {item.status === "unclaimed" && (
              <div className="flex gap-2">
                <Button onClick={() => handleClaim(item.id)} className="flex-1">
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Mark as Claimed
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI Analysis */}
        {item.ai_analysis?.analysis && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>AI Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Extracted Keywords</span>
                  <Badge variant="outline">{item.ai_analysis.analysis.extracted_keywords.join(", ")}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Item Type</span>
                  <span className="font-medium">{item.ai_analysis.analysis.item_type}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Unique Identifiers</span>
                  <span className="text-sm">{item.ai_analysis.analysis.unique_identifiers.join(", ") || "None"}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Color</span>
                  <span className="font-medium">{item.ai_analysis.analysis.color}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Brand</span>
                  <span className="font-medium">{item.ai_analysis.analysis.brand || "Unknown"}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">AI Confidence</span>
                  <span className="font-medium">{(item.ai_analysis.analysis.confidence * 100).toFixed(0)}%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Matches */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Potential Matches</CardTitle>
                <CardDescription>
                  {loading ? "Searching for matches..." : `${matches.length} potential match(es) found`}
                </CardDescription>
              </div>
              {loading && <Loader2 className="h-5 w-5 animate-spin" />}
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
                <p className="text-muted-foreground">Analyzing items with AI...</p>
              </div>
            ) : matches.length === 0 ? (
              <div className="text-center py-12">
                <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No matches found yet.</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Check back later as new items are reported.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {matches.map((match, index) => (
                  <MatchCard
                    key={index}
                    match={match}
                    onClaim={() => handleClaim(match.found_item.id)}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="mt-8 text-center">
          <Button variant="outline" onClick={() => window.location.reload()}>
            Refresh Matches
          </Button>
        </div>
      </div>
    </div>
  );
}

function MatchCard({ match, onClaim }: { match: MatchResult; onClaim: () => void }) {
  return (
    <Card className="border-l-4" style={{ borderLeftColor: getMatchColor(match.match_score) }}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{match.found_item.name}</CardTitle>
            <CardDescription>
              Found at: {match.found_item.location} | {match.found_item.category}
            </CardDescription>
          </div>
          {getMatchBadge(match.match_score)}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-muted-foreground mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-muted-foreground mb-2">{match.found_item.description}</p>
            <div className="flex flex-wrap gap-2">
              {match.key_similarities.slice(0, 3).map((sim, i) => (
                <Badge key={i} variant="outline" className="text-green-600 border-green-200 bg-green-50">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  {sim}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        {match.key_differences.length > 0 && (
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground mb-1">Differences:</p>
              <div className="flex flex-wrap gap-2">
                {match.key_differences.slice(0, 3).map((diff, i) => (
                  <Badge key={i} variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">
                    <XCircle className="h-3 w-3 mr-1" />
                    {diff}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t">
          <div className="text-sm">
            <span className="text-muted-foreground">Match Score: </span>
            <span className="font-bold">{(match.match_score * 100).toFixed(0)}%</span>
          </div>
          <Button size="sm" onClick={onClaim}>
            Claim This Item
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function getMatchColor(score: number): string {
  if (score >= 0.8) return "#22c55e"; // green
  if (score >= 0.6) return "#3b82f6"; // blue
  if (score >= 0.4) return "#eab308"; // yellow
  return "#6b7280"; // gray
}

function getMatchBadge(score: number) {
  if (score >= 0.8) return <Badge className="bg-green-500 hover:bg-green-600">Excellent Match</Badge>;
  if (score >= 0.6) return <Badge className="bg-blue-500 hover:bg-blue-600">Good Match</Badge>;
  if (score >= 0.4) return <Badge className="bg-yellow-500 hover:bg-yellow-600">Possible Match</Badge>;
  return <Badge className="bg-gray-500 hover:bg-gray-600">Low Confidence</Badge>;
}