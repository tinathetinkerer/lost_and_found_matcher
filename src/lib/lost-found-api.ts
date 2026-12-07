/**
 * Lost and Found Matcher API Client
 * TypeScript client for the Python backend API
 */

// Use VITE_API_URL for Vercel (build-time) or process.env for TanStack Start (runtime)
// For production on Render, the API is served from the same domain (backed by Flask)
// Falls back to localhost for local development
const API_BASE_URL =
  (import.meta.env ? import.meta.env["VITE_API_URL"] : undefined) ||
  (typeof process !== "undefined" && process.env ? process.env["VITE_API_URL"] : undefined) ||
  (typeof window !== "undefined" ? window.location.origin : "http://localhost:5000");

/**
 * Read a JSON response body without exploding on an HTML error page.
 *
 * A misrouted request (wrong API URL, service down, SPA fallback catching
 * /api/*) answers with `<!doctype html>`, and response.json() then throws the
 * useless "Unexpected token '<'" error that hides the real problem.
 */
async function readJson<T>(response: Response, fallbackMessage: string): Promise<T> {
  const text = await response.text();

  if (!text) {
    if (!response.ok) {
      throw new Error(`${fallbackMessage} (HTTP ${response.status})`);
    }
    return {} as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(
      `${fallbackMessage}: the API returned a non-JSON response (HTTP ${response.status}). ` +
        `Check that the backend is running and that VITE_API_URL points to it.`,
    );
  }
}


export interface FoundItem {
  id: string;
  name: string;
  location: string;
  description: string;
  category: string;
  image_url?: string;
  found_date: string;
  status: string;
  created_at: string;
  ai_analysis?: {
    success: boolean;
    analysis: {
      item_type: string;
      color: string;
      brand: string;
      distinctive_features: string[];
      condition: string;
      material: string;
      size_estimate: string;
      confidence: number;
    };
    model_used: string;
    note?: string;
  };
}

export interface LostItem {
  id: string;
  name: string;
  location: string;
  description: string;
  category: string;
  image_url?: string;
  lost_date: string;
  status: string;
  created_at: string;
  ai_analysis?: {
    success: boolean;
    analysis: {
      extracted_keywords: string[];
      item_type: string;
      unique_identifiers: string[];
      color: string;
      brand: string;
      location_hint: string;
      confidence: number;
    };
    model_used: string;
    note?: string;
  };
}

export interface MatchResult {
  found_item: FoundItem;
  lost_item: LostItem;
  match_score: number;
  match_reason: string;
  key_similarities: string[];
  key_differences: string[];
  confidence: number;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

// ==================== FOUND ITEMS ====================

export async function getFoundItems(params?: {
  location?: string;
  category?: string;
  status?: string;
}): Promise<FoundItem[]> {
  const url = new URL(`${API_BASE_URL}/api/found-items`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value) url.searchParams.append(key, value);
    });
  }

  const response = await fetch(url.toString());
  const data = await readJson<{ items?: FoundItem[]; error?: string }>(
    response,
    "Failed to load found items",
  );
  if (!response.ok) {
    throw new Error(data.error || "Failed to load found items");
  }
  return data.items || [];
}

export async function createFoundItem(data: {
  name: string;
  location: string;
  description: string;
  category: string;
  image_url?: string | undefined;
  found_date?: string | undefined;
  status?: string | undefined;
}): Promise<FoundItem> {
  const response = await fetch(`${API_BASE_URL}/api/found-items`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  const result = await readJson<{ item: FoundItem; error?: string }>(
    response,
    "Failed to create found item",
  );
  if (!response.ok) {
    throw new Error(result.error || "Failed to create found item");
  }
  return result.item;
}

export async function getFoundItemById(id: string): Promise<FoundItem> {
  const response = await fetch(`${API_BASE_URL}/api/found-items/${id}`);
  const data = await readJson<{ item: FoundItem; error?: string }>(
    response,
    "Failed to load found item",
  );
  if (!response.ok) {
    throw new Error(data.error || "Failed to load found item");
  }
  return data.item;
}

export async function analyzeFoundItem(id: string): Promise<FoundItem> {
  const response = await fetch(`${API_BASE_URL}/api/found-items/${id}/analyze`, {
    method: "POST",
  });
  const data = await readJson<{ item: FoundItem; error?: string }>(
    response,
    "Failed to analyze found item",
  );
  if (!response.ok) {
    throw new Error(data.error || "Failed to analyze found item");
  }
  return data.item;
}

// ==================== LOST ITEMS ====================

export async function getLostItems(params?: {
  location?: string;
  category?: string;
  status?: string;
}): Promise<LostItem[]> {
  const url = new URL(`${API_BASE_URL}/api/lost-items`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value) url.searchParams.append(key, value);
    });
  }

  const response = await fetch(url.toString());
  const data = await readJson<{ items?: LostItem[]; error?: string }>(
    response,
    "Failed to load lost items",
  );
  if (!response.ok) {
    throw new Error(data.error || "Failed to load lost items");
  }
  return data.items || [];
}

export async function createLostItem(data: {
  name: string;
  location: string;
  description: string;
  category: string;
  image_url?: string | undefined;
  lost_date?: string | undefined;
  status?: string | undefined;
}): Promise<LostItem> {
  const response = await fetch(`${API_BASE_URL}/api/lost-items`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  const result = await readJson<{ item: LostItem; error?: string }>(
    response,
    "Failed to create lost item",
  );
  if (!response.ok) {
    throw new Error(result.error || "Failed to create lost item");
  }
  return result.item;
}

export async function getLostItemById(id: string): Promise<LostItem> {
  const response = await fetch(`${API_BASE_URL}/api/lost-items/${id}`);
  const data = await readJson<{ item: LostItem; error?: string }>(
    response,
    "Failed to load lost item",
  );
  if (!response.ok) {
    throw new Error(data.error || "Failed to load lost item");
  }
  return data.item;
}

export async function analyzeLostItem(id: string): Promise<LostItem> {
  const response = await fetch(`${API_BASE_URL}/api/lost-items/${id}/analyze`, {
    method: "POST",
  });
  const data = await readJson<{ item: LostItem; error?: string }>(
    response,
    "Failed to analyze lost item",
  );
  if (!response.ok) {
    throw new Error(data.error || "Failed to analyze lost item");
  }
  return data.item;
}

// ==================== MATCHING ====================

export async function findMatches(lostItemId: string, foundItemId?: string): Promise<MatchResult[]> {
  const response = await fetch(`${API_BASE_URL}/api/match`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lost_item_id: lostItemId, found_item_id: foundItemId }),
  });

  const data = await readJson<{ matches?: MatchResult[]; error?: string }>(
    response,
    "Failed to find matches",
  );
  if (!response.ok) {
    throw new Error(data.error || "Failed to find matches");
  }
  return data.matches || [];
}

export async function findAllMatches(lostItemId: string): Promise<MatchResult[]> {
  const response = await fetch(`${API_BASE_URL}/api/match/all`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lost_item_id: lostItemId }),
  });

  const data = await readJson<{ matches?: MatchResult[]; error?: string }>(
    response,
    "Failed to find matches",
  );
  if (!response.ok) {
    throw new Error(data.error || "Failed to find matches");
  }
  return data.matches || [];
}

export interface AllMatch extends MatchResult {
  model_used?: string;
  /** Why the keyword matcher answered, when it did. */
  note?: string;
}

/**
 * How the backend is configured for AI calls.
 *
 * Reported by /api/matches and /api/health so the UI can explain *why* a score
 * came from the keyword matcher instead of assuming the key is missing. The
 * API key itself is never included: only its env var name, length and a
 * non-reversible fingerprint.
 */
export interface AiStatus {
  configured: boolean;
  key_env?: string | null;
  key_length?: number;
  key_fingerprint?: string | null;
  url: string;
  url_is_default?: boolean;
  model: string;
  model_is_default?: boolean;
  timeout?: number;
  last_error?: string | null;
  hint?: string | null;
  probe?: {
    ok: boolean;
    status?: number | null;
    error?: string | null;
    hint?: string | null;
  };
}

export interface AllMatchesResponse {
  matches: AllMatch[];
  scoring?: "ai" | "heuristic";
  ai_requested?: boolean;
  ai_pairs_scored?: number;
  ai?: AiStatus;
  ai_error?: string | null;
  truncated?: boolean;
}

export async function getAllMatchesResponse(): Promise<AllMatchesResponse> {
  const response = await fetch(`${API_BASE_URL}/api/matches`);
  const data = await readJson<AllMatchesResponse & { error?: string }>(
    response,
    "Failed to load matches",
  );
  if (!response.ok) {
    throw new Error(data.error || "Failed to load matches");
  }
  return { ...data, matches: data.matches || [] };
}

export async function getAllMatches(): Promise<AllMatch[]> {
  const data = await getAllMatchesResponse();
  return data.matches;
}

/** Absolute URL of the AI diagnostics endpoint, for "test the connection" links. */
export function aiStatusUrl(probe = true): string {
  return `${API_BASE_URL}/api/ai-status${probe ? "?probe=1" : ""}`;
}

// ==================== STATUS ====================

export async function updateItemStatus(itemId: string, status: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/items/${itemId}/status`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    throw new Error("Failed to update item status");
  }
}

// ==================== UTILITIES ====================

export async function getCategories(): Promise<string[]> {
  const response = await fetch(`${API_BASE_URL}/api/categories`);
  const data = await readJson<{ categories?: string[]; error?: string }>(
    response,
    "Failed to load categories",
  );
  if (!response.ok) {
    throw new Error(data.error || "Failed to load categories");
  }
  return data.categories || [];
}

export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`);
    return response.ok;
  } catch {
    return false;
  }
}