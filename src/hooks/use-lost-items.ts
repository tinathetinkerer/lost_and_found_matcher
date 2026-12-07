import { useQuery } from "@tanstack/react-query";
import { getLostItems } from "@/lib/lost-found-api";

export function useLostItems() {
  const { data: lostItems = [], isLoading, error, refetch } = useQuery({
    queryKey: ["lost-items"],
    queryFn: () => getLostItems(),
  });

  return { lostItems, isLoading, error, refetch };
}