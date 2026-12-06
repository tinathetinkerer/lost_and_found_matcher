import { useQuery } from "@tanstack/react-query";
import { getCategories } from "@/lib/lost-found-api";

/**
 * Mirrors the list served by GET /api/categories.
 * Used as placeholder data so the report forms stay usable even while the
 * API is cold, slow, or unreachable.
 */
export const FALLBACK_CATEGORIES = [
  "Electronics",
  "Wallet/ID",
  "Clothing",
  "Keys",
  "Umbrella",
  "Bags/Backpacks",
  "Jewelry",
  "Documents",
  "Other",
];

export function useCategories() {
  const { data, isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
    staleTime: 60 * 60 * 1000,
    placeholderData: FALLBACK_CATEGORIES,
  });

  // Never return an empty list: an empty <select> makes the form unfillable.
  const categories = data && data.length > 0 ? data : FALLBACK_CATEGORIES;

  return { categories, isLoading };
}
