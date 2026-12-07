import { useQuery } from "@tanstack/react-query";
import { getAllMatchesResponse } from "@/lib/lost-found-api";

/**
 * Every suggested lost/found pair, as scored by the backend sweep.
 * Shared by the home page counter and the "All matches" page.
 *
 * The response also carries the backend's own report of how AI scoring went
 * (`ai`, `aiPairsScored`, `scoring`), so the UI can explain a keyword fallback
 * instead of guessing at the cause.
 */
export function useAllMatches() {
  const {
    data,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["all-matches"],
    queryFn: getAllMatchesResponse,
    staleTime: 30_000,
    retry: false,
  });

  return {
    matches: data?.matches ?? [],
    scoring: data?.scoring,
    aiRequested: data?.ai_requested,
    aiPairsScored: data?.ai_pairs_scored,
    ai: data?.ai,
    aiError: data?.ai_error ?? data?.ai?.last_error ?? null,
    truncated: data?.truncated,
    isLoading,
    error,
    refetch,
  };
}
