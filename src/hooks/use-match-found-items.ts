import { useQuery } from "@tanstack/react-query";
import { findAllMatches } from "@/lib/lost-found-api";

export function useMatchFoundItems() {
  const { data: matches = [], isLoading, error, refetch } = useQuery({
    queryKey: ["matches"],
    queryFn: findAllMatches,
  });

  return { matches, isLoading, error, refetch };
}