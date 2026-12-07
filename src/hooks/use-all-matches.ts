import { useQuery } from "@tanstack/react-query";
import { getAllMatches } from "@/lib/lost-found-api";

/**
 * Every suggested lost/found pair, as scored by the backend sweep.
 * Shared by the home page counter and the "All matches" page.
 */
export function useAllMatches() {
  const {
    data: matches = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["all-matches"],
    queryFn: getAllMatches,
    staleTime: 30_000,
    retry: false,
  });

  return { matches, isLoading, error, refetch };
}
