import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NavBar } from "@/components/NavBar";
import { useAllMatches } from "@/hooks";
import { formatDate, formatScore } from "@/lib/format";
import { aiStatusUrl } from "@/lib/lost-found-api";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  XCircle,
} from "lucide-react";

export const Route = createFileRoute("/matches")({
  component: AllMatchesPage,
  head: () => ({
    meta: [
      { title: "All matches - Lost and Found Matcher" },
      {
        name: "description",
        content: "Every suggested pair between a lost report and a found report, ranked by score.",
      },
    ],
  }),
});

function scoreBadge(score: number) {
  if (score >= 0.8) return <Badge className="bg-green-500 hover:bg-green-600">Excellent match</Badge>;
  if (score >= 0.6) return <Badge className="bg-blue-500 hover:bg-blue-600">Good match</Badge>;
  if (score >= 0.4) return <Badge className="bg-yellow-500 hover:bg-yellow-600">Possible match</Badge>;
  return <Badge className="bg-gray-500 hover:bg-gray-600">Low confidence</Badge>;
}

/** Banner shown above the match list when keyword scores need explaining. */
type AiNotice = {
  tone: "setup" | "error" | "info";
  title: string;
  body: string;
  detail?: string;
};

function AllMatchesPage() {
  const { matches, isLoading, error, refetch, ai, aiPairsScored } = useAllMatches();

  const usesFallback = useMemo(
    () => matches.some((match) => match.model_used === "keyword-heuristic"),
    [matches],
  );

  // The backend reports *why* keyword scores were used, so state that instead
  // of assuming the key is missing: a configured key whose call failed, or a
  // pair outside MATCHES_AI_LIMIT, also carries a heuristic score.
  const aiNotice = useMemo<AiNotice | null>(() => {
    if (matches.length === 0 || (!usesFallback && !ai)) return null;

    if (ai && !ai.configured) {
      return {
        tone: "setup",
        title: "AI scoring is off: no API key reaches the server",
        body: "Add SAIA_API_KEY under Environment for the deployed service, then redeploy. Every score currently comes from the built-in keyword matcher.",
        detail: `Looked for SAIA_API_KEY / SAIA_TOKEN · endpoint ${ai.url} · model ${ai.model}`,
      };
    }

    if (ai && !aiPairsScored) {
      return {
        tone: "error",
        title: "AI is configured, but the call failed",
        body: ai.last_error || "The API did not answer.",
        detail: [
          ai.hint,
          `Key read from ${ai.key_env} (${ai.key_length} chars) · model ${ai.model}`,
          `Run a connection test at ${aiStatusUrl()} for the raw result.`,
        ]
          .filter(Boolean)
          .join(" "),
      };
    }

    if (ai && aiPairsScored && usesFallback) {
      return {
        tone: "info",
        title: "Top pairs scored by the AI, the rest by the keyword matcher",
        body: `${aiPairsScored} pair(s) were sent to ${ai.model}; the remaining scores come from the keyword matcher, which also ranks candidates before the AI sees them.`,
      };
    }

    if (!ai && usesFallback) {
      return {
        tone: "info",
        title: "Some scores come from the keyword matcher",
        body: "This server does not report its AI status, so the cause is unknown. Open /api/ai-status on the API host to check the configuration.",
      };
    }

    return null;
  }, [ai, aiPairsScored, matches.length, usesFallback]);

  const lostCount = useMemo(
    () => new Set(matches.map((match) => match.lost_item.id)).size,
    [matches],
  );

  return (
    <div className="min-h-screen bg-background px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <NavBar />

      <div className="mx-auto max-w-4xl">
        <header className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#E07A5F] shadow-card">
            <Sparkles className="h-3.5 w-3.5" />
            Scored pairs
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            All matches
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground">
            Every lost report compared against every found report, newest first and sorted by how
            closely the details line up.
          </p>
        </header>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <p>
            {isLoading
              ? "Scoring reports…"
              : `${matches.length} match(es) across ${lostCount} lost report(s)`}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Re-scan
          </Button>
        </div>

        {aiNotice ? (
          <div
            className={`mt-6 flex items-start gap-3 rounded-2xl border p-4 text-sm ${
              aiNotice.tone === "error"
                ? "border-destructive/30 bg-destructive/5 text-destructive"
                : aiNotice.tone === "setup"
                  ? "border-amber-300/60 bg-amber-50 text-amber-900"
                  : "border-[#E4E4E7] bg-[#FAF9F6] text-[#71717A]"
            }`}
          >
            {aiNotice.tone === "error" ? (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            ) : (
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#E07A5F]" />
            )}
            <div className="space-y-1">
              <p className="font-medium">{aiNotice.title}</p>
              <p>{aiNotice.body}</p>
              {aiNotice.detail ? <p className="text-xs opacity-80">{aiNotice.detail}</p> : null}
            </div>
          </div>
        ) : null}

        {error ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{error instanceof Error ? error.message : "Failed to load matches"}</p>
          </div>
        ) : null}

        {isLoading ? (
          <div className="flex flex-col items-center gap-3 py-20 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p>Comparing lost and found reports…</p>
          </div>
        ) : matches.length === 0 ? (
          <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-dashed border-[#E4E4E7] bg-white/70 px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F0EB] text-[#A1A1AA]">
              <Search className="h-6 w-6" />
            </span>
            <div>
              <p className="text-base font-semibold text-[#18181B]">No matches yet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-[#71717A]">
                A match appears as soon as one lost report and one found report share enough detail —
                the category, the place or distinctive words in the description.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link to="/lost">
                <Button size="sm" className="rounded-xl">
                  <MapPin className="mr-2 h-4 w-4" />
                  Report a lost item
                </Button>
              </Link>
              <Link to="/found">
                <Button size="sm" variant="outline" className="rounded-xl">
                  <Camera className="mr-2 h-4 w-4" />
                  Report a found item
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <ul className="mt-8 space-y-4">
            {matches.map((match) => {
              const lost = match.lost_item;
              const found = match.found_item;
              return (
                <li
                  key={`${lost.id}-${found.id}`}
                  className="rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-card"
                  style={{
                    borderLeftWidth: "4px",
                    borderLeftColor:
                      match.match_score >= 0.8
                        ? "#22c55e"
                        : match.match_score >= 0.6
                          ? "#3b82f6"
                          : match.match_score >= 0.4
                            ? "#eab308"
                            : "#6b7280",
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium uppercase tracking-wide text-[#71717A]">
                        Lost ↔ Found
                      </p>
                      <h2 className="mt-1 text-base font-semibold text-[#18181B]">
                        {lost.name} <span className="text-[#A1A1AA]">↔</span> {found.name}
                      </h2>
                      <p className="mt-1 text-sm text-[#71717A]">
                        {lost.category} · lost {formatDate(lost.lost_date)} · found{" "}
                        {formatDate(found.found_date)}
                      </p>
                    </div>
                    <div className="text-right">
                      {scoreBadge(match.match_score)}
                      <p className="mt-2 text-sm font-bold text-[#18181B]">
                        {formatScore(match.match_score)}
                      </p>
                    </div>
                  </div>

                  {match.match_reason ? (
                    <p className="mt-3 text-sm text-[#71717A]">{match.match_reason}</p>
                  ) : null}

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-[#FAF9F6] p-3 text-sm">
                      <p className="flex items-center gap-2 font-medium text-[#E07A5F]">
                        <MapPin className="h-4 w-4" />
                        Lost at {lost.location}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[#71717A]">{lost.description}</p>
                    </div>
                    <div className="rounded-xl bg-[#FAF9F6] p-3 text-sm">
                      <p className="flex items-center gap-2 font-medium text-emerald-600">
                        <Camera className="h-4 w-4" />
                        Found at {found.location}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[#71717A]">{found.description}</p>
                    </div>
                  </div>

                  {match.key_similarities.length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {match.key_similarities.slice(0, 4).map((similarity, index) => (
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
                  ) : null}

                  {match.key_differences.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-2">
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

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E4E7] pt-3">
                    <p className="text-xs text-[#71717A]">
                      Scored by {match.model_used === "keyword-heuristic" ? "keyword matcher" : "AI"}
                    </p>
                    <Link to="/results/$id" params={{ id: lost.id }}>
                      <Button size="sm" variant="outline" className="rounded-xl">
                        Open lost report
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-12 rounded-3xl border border-[#E4E4E7] bg-white px-6 py-8 text-center shadow-card">
          <h2 className="text-lg font-semibold text-[#18181B]">Recognise your item?</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#71717A]">
            Open the lost report to claim the item, or browse the full lists to double-check.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/found-items">
              <Button variant="outline" className="h-11 w-full rounded-xl px-5 sm:w-auto">
                <Camera className="mr-2 h-4 w-4" />
                All found items
              </Button>
            </Link>
            <Link to="/lost-items">
              <Button variant="outline" className="h-11 w-full rounded-xl px-5 sm:w-auto">
                <MapPin className="mr-2 h-4 w-4" />
                All lost items
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
