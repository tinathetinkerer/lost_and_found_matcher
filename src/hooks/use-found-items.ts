import { useQuery } from "@tanstack/react-query";
import { getFoundItems } from "@/lib/lost-found-api";

export function useFoundItems() {
  const { data: foundItems = [], isLoading, error, refetch } = useQuery({
    queryKey: ["found-items"],
    queryFn: () => getFoundItems(),
  });

  return { foundItems, isLoading, error, refetch };
}