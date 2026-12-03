import { useQuery } from "@tanstack/react-query";
import { getFoundItems, getLostItems } from "@/lib/lost-found-api";

export function useMatchFoundItems() {
  const { data: foundItems = [] } = useQuery({
    queryKey: ["found-items"],
    queryFn: getFoundItems,
  });

  const { data: lostItems = [] } = useQuery({
    queryKey: ["lost-items"],
    queryFn: getLostItems,
  });

  // Return a combined view of found and lost items as "matches" for display
  // In production, this would call the actual matching API
  return { matches: [...foundItems.slice(0, 3), ...lostItems.slice(0, 3)], foundItems, lostItems, isLoading: false, error: null, refetch: () => {} };
}