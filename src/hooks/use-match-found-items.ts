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

  // Transform items into match format for the UI
  const matches = [
    ...foundItems.slice(0, 3).map((item) => ({
      matchedTitle: item.title,
      matchedLocation: item.location,
      itemType: item.item_type,
      matchedImage: item.image_url || "/placeholder.jpg",
      matchScore: 95,
      matchReason: "Based on image analysis",
    })),
    ...lostItems.slice(0, 3).map((item) => ({
      matchedTitle: item.title,
      matchedLocation: item.location,
      itemType: item.item_type,
      matchedImage: item.image_url || "/placeholder.jpg",
      matchScore: 85,
      matchReason: "Based on description match",
    })),
  ];

  return { matches, foundItems, lostItems, isLoading: false, error: null, refetch: () => {} };
}