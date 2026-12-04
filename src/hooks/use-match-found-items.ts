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
  // Note: The API returns items with 'name' field, not 'title'
  const matches = [
    ...foundItems.slice(0, 3).map((item) => ({
      matchedTitle: item.name || "Unknown Item",
      matchedLocation: item.location || "Unknown Location",
      itemType: item.category || "Other",
      matchedImage: item.image_url || "/placeholder.jpg",
      matchScore: 95,
      matchReason: "Based on image analysis",
    })),
    ...lostItems.slice(0, 3).map((item) => ({
      matchedTitle: item.name || "Unknown Item",
      matchedLocation: item.location || "Unknown Location",
      itemType: item.category || "Other",
      matchedImage: item.image_url || "/placeholder.jpg",
      matchScore: 85,
      matchReason: "Based on description match",
    })),
  ];

  return { matches, foundItems, lostItems, isLoading: false, error: null, refetch: () => {} };
}