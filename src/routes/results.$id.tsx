import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { NavBar } from "@/components/NavBar";
import { formatDate, formatScore } from "@/lib/format";
import {
  getLostItemById,
  findAllMatches,
  updateItemStatus,
  MatchResult,
  LostItem,
} from "@/lib/lost-found-api";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle,
  Info,
  Loader2,
  MapPin,
  Search,
  Tag,
  XCircle,
} from "lucide-react";

export const Route = createFileRoute("/results/$id")({
  component: ResultsPage,
  loader: async ({ params }) => {
    try {
      const item = await getLostItemById(params.id);
      return { item };
    } catch (error) {
      console.error(error);
      // A stale or mistyped report id should land on the 404 page, not the
      // generic error screen.
      throw notFound();
    }
  },
  head: () => ({
    meta: [
      { title: "Match Results - Lost and Found Matcher" },
      { name: "description", content: "View matches for a lost item report" },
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

  const handleClaim = async () => {
    try {
      await updateItemStatus(item.id, "claimed");
      setItem((previous) => ({ ...previous, status: "claimed" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const handleFoundClaim = async (foundItemId: string) => {
    try {
      // Claiming a found item means it has been returned, so the lost report
      // that matched it is settled too.
      await updateItemStatus(foundItemId, "claimed");
      await updateItemStatus(item.id, "claimed");
      setItem((previous) => ({ ...previous, status: "claimed" }));
      setMatches((previous) => previous.filter((match) => match.found_item.id !== foundItemId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <NavBar />

      <div className="mx-auto max-w-4xl">
        <Link
          to="/matches"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#71717A] transition-colors hover:text-[#E07A5F]"
        >
          <ArrowLeft className="h-4 w-4" />
          All matches
        </Link>

        <div className="mt-4 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Match results
          </h1>
          <p className="mt-3 text-base text-muted-foreground">
            Everything the matcher found for this lost report, best match first.
          </p>
        </div>

        {error ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}

        <Card className="mt-8">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Your lost item</CardTitle>
                <CardDescription>
                  {item.status === "claimed"
                    ? "This item has been claimed"
                    : "Reported and still being matched"}
                </CardDescription>
              </div>
              <Badge className={item.status === "claimed" ? "bg-emerald-500" : "bg-[#E07A5F]"}>
                {item.status === "claimed" ? "Claimed" : "Missing"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-[#18181B]">{item.name}</h2>
              <p className="mt-1 text-muted-foreground">{item.description}</p>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-[#E4E4E7] pt-3 text-sm text-[#71717A] sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0" />
                <span>{item.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 shrink-0" />
                <span>
                  {item.category} · lost {formatDate(item.lost_date)}
                </span>
              </div>
            </div>

            {item.status !== "claimed" ? (
              <Button onClick={handleClaim} className="w-full rounded-xl">
                <CheckCircle className="mr-2 h-4 w-4" />
                Mark as claimed
              </Button>
            ) : null}
          </CardContent>
        </Card>

        {item.ai_analysis?.analysis ? (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>AI analysis</CardTitle>
              <CardDescription>What the matcher extracted from your lost report.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <DetailRow
                label="Keywords"
                value={item.ai_analysis.analysis.extracted_keywords.join(", ") || "None"}
              />
              <DetailRow label="Item type" value={item.ai_analysis.analysis.item_type} />
              <DetailRow
                label="Unique identifiers"
                value={item.ai_analysis.analysis.unique_identifiers.join(", ") || "None"}
              />
              <DetailRow label="Colour" value={item.ai_analysis.analysis.color} />
              <DetailRow label="Brand" value={item.ai_analysis.analysis.brand || "Unknown"} />
              <DetailRow
                label="Confidence"
                value={formatScore(item.ai_analysis.analysis.confidence)}
              />
              {item.ai_analysis.note ? (
                <p className="rounded-xl bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">
                  {item.ai_analysis.note}
                </p>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        <Card className="mt-6">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Potential matches</CardTitle>
                <CardDescription>
                  {loading ? "Searching for matches…" : `${matches.length} match(es) found`}
                </CardDescription>
              </div>
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-12 text-center">
                <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin" />
                <p className="text-muted-foreground">Comparing reports…</p>
              </div>
            ) : matches.length === 0 ? (
              <div className="py-12 text-center">
                <Search className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                <p className="text-muted-foreground">No matches found yet.</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Check back later as new items are reported, or browse every pair on the all matches
                  page.
                </p>
                <Link to="/matches" className="mt-4 inline-block">
                  <Button variant="outline" size="sm" className="rounded-xl">
                    View all matches
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {matches.map((match) => (
                  <MatchCard
                    key={match.found_item.id}
                    match={match}
                    onClaim={() => handleFoundClaim(match.found_item.id)}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button variant="outline" onClick={() => window.location.reload()}>
            Refresh matches
          </Button>
          <Link to="/found-items">
            <Button variant="ghost">
              <Camera className="mr-2 h-4 w-4" />
              Browse found items
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-foreground">{value}</span>
    </div>
  );
}
function MatchCard({ match, onClaim }: { match: MatchResult; onClaim: () => void }) {
  return (
    <div
      className="rounded-2xl border border-[#E4E4E7] bg-white p-4 shadow-card"
      style={{ borderLeftWidth: "4px", borderLeftColor: getMatchColor(match.match_score) }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-[#18181B]">{match.found_item.name}</h3>
          <p className="text-sm text-[#71717A]">
            Found at {match.found_item.location} · {match.found_item.category}
          </p>
        </div>
        {getMatchBadge(match.match_score)}
      </div>

      <div className="mt-3 flex items-start gap-3">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="mb-2 text-sm text-muted-foreground">{match.found_item.description}</p>
          {match.match_reason ? (
            <p className="mb-2 text-xs text-muted-foreground">{match.match_reason}</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {match.key_similarities.slice(0, 3).map((similarity, index) => (
              <Badge
                key={index}
                variant="outline"
                className="border-green-200 bg-green-50 text-green-700"
              >
                <CheckCircle className="mr-1 h-3 w-3" />
                {similarity}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      {match.key_differences.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {match.key_differences.slice(0, 3).map((difference, index) => (
            <Badge
              key={index}
              variant="outline"
              className="border-amber-200 bg-amber-50 text-amber-700"
            >
              <XCircle className="mr-1 h-3 w-3" />
              {difference}
            </Badge>
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex items-center justify-between border-t border-[#E4E4E7] pt-3">
        <div className="text-sm">
          <span className="text-muted-foreground">Match score: </span>
          <span className="font-bold text-[#18181B]">{formatScore(match.match_score)}</span>
        </div>
        <Button size="sm" className="rounded-xl" onClick={onClaim}>
          Claim this item
        </Button>
      </div>
    </div>
  );
}

function getMatchColor(score: number): string {
  if (score >= 0.8) return "#22c55e";
  if (score >= 0.6) return "#3b82f6";
  if (score >= 0.4) return "#eab308";
  return "#6b7280";
}

function getMatchBadge(score: number) {
  if (score >= 0.8) return <Badge className="bg-green-500 hover:bg-green-600">Excellent match</Badge>;
  if (score >= 0.6) return <Badge className="bg-blue-500 hover:bg-blue-600">Good match</Badge>;
  if (score >= 0.4) return <Badge className="bg-yellow-500 hover:bg-yellow-600">Possible match</Badge>;
  return <Badge className="bg-gray-500 hover:bg-gray-600">Low confidence</Badge>;
}
