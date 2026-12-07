"""
Lost and Found Matcher - AI Analysis Module
Uses SAIA API (OpenAI-compatible) to analyze images and generate item characteristics.
"""

import os
import json
import re
import requests
from typing import Optional, Dict, Any

# API Configuration
SAIA_API_KEY = os.environ.get("SAIA_API_KEY")
SAIA_API_URL = os.environ.get("SAIA_API_URL", "https://api.saia.com/v1/chat/completions")
SAIA_MODEL = os.environ.get("SAIA_MODEL", "gpt-4o-mini")


def ai_available() -> bool:
    """Whether a SAIA API key is configured, i.e. AI calls can be made."""
    return bool(SAIA_API_KEY)


def get_headers():
    """Get API headers for SAIA API."""
    if not SAIA_API_KEY:
        return None
    return {
        "Authorization": f"Bearer {SAIA_API_KEY}",
        "Content-Type": "application/json"
    }


def call_saia_api(messages: list, response_format: Optional[dict] = None) -> Optional[dict]:
    """
    Call the SAIA API with the given messages.
    
    Args:
        messages: List of message objects with role and content
        response_format: Optional response format (e.g., {"type": "json_object"})
    
    Returns:
        The API response as a dictionary, or None if API call fails
    """
    headers = get_headers()
    if not headers:
        return None
    
    payload = {
        "model": SAIA_MODEL,
        "messages": messages
    }
    
    if response_format:
        payload["response_format"] = response_format
    
    try:
        response = requests.post(SAIA_API_URL, json=payload, headers=headers, timeout=30)
        response.raise_for_status()
        result = response.json()
        return result.get("choices", [{}])[0].get("message", {}).get("content", "")
    except Exception as e:
        print(f"SAIA API error: {e}")
        return None


def analyze_found_item_image(
    image_url: Optional[str] = None,
    description: str = "",
    name: str = ""
) -> Dict[str, Any]:
    """
    Analyze a found item image using SAIA API to extract characteristics.
    
    Returns a dictionary with:
    - item_type: The type/category of item
    - color: Dominant colors
    - brand: Any visible brand logos
    - distinctive_features: Notable characteristics
    - condition: Item condition assessment
    - confidence: AI confidence score (0-1)
    """
    
    # Build the prompt for image analysis
    prompt = f"""You are an AI assistant analyzing images of found items for a lost and found system.

Item Information:
- Name/Description: {name or 'Not provided'}
- User Description: {description or 'Not provided'}

{'Image URL provided for analysis.' if image_url else 'No image URL provided.'}

Please analyze this found item and return a JSON object with the following structure:
{{
    "item_type": "specific category (e.g., 'backpack', 'wallet', 'phone', 'keys', 'umbrella')",
    "color": "dominant color(s)",
    "brand": "any visible brand (or 'unknown')",
    "distinctive_features": ["list of notable characteristics"],
    "condition": "good/fair/poor/damaged",
    "material": "primary material if visible",
    "size_estimate": "small/medium/large/extra-large",
    "confidence": 0.0-1.0
}}

Return ONLY valid JSON. Do not include any explanation text before or after the JSON."""

    response = call_saia_api([
        {"role": "system", "content": "You are an AI assistant that analyzes found items. Always respond with valid JSON."},
        {"role": "user", "content": prompt}
    ], {"type": "json_object"})
    
    if response:
        try:
            result = json.loads(response)
            return {
                "success": True,
                "analysis": result,
                "model_used": SAIA_MODEL
            }
        except json.JSONDecodeError:
            pass

    # Fallback: Generate mock analysis for local testing
    return {
        "success": False,
        "analysis": {
            "item_type": "unknown",
            "color": "unknown",
            "brand": "unknown",
            "distinctive_features": ["no image available"],
            "condition": "unknown",
            "material": "unknown",
            "size_estimate": "unknown",
            "confidence": 0.0
        },
        "model_used": SAIA_MODEL,
        "note": "AI analysis not available - no API key configured"
    }


def analyze_lost_item_description(
    description: str,
    name: str = "",
    category: str = ""
) -> Dict[str, Any]:
    """
    Analyze a lost item description to extract key characteristics for matching.
    
    Returns a dictionary with:
    - extracted_keywords: Important keywords for matching
    - item_type: Categorized type
    - unique_identifiers: Distinguishing features
    - confidence: AI confidence score
    """
    
    prompt = f"""You are an AI assistant helping match lost items with found items.

Lost Item Information:
- Name: {name or 'Not provided'}
- Category: {category or 'Not provided'}
- Description: {description or 'Not provided'}

Extract key characteristics that would help match this lost item with a found item.
Return a JSON object with:
{{
    "extracted_keywords": ["important keywords for searching"],
    "item_type": "categorized type",
    "unique_identifiers": ["distinguishing features"],
    "color": "mentioned colors",
    "brand": "mentioned brand if any",
    "location_hint": "where it might have been lost based on description",
    "confidence": 0.0-1.0
}}

Return ONLY valid JSON. Do not include any explanation text."""

    response = call_saia_api([
        {"role": "system", "content": "You are an AI assistant that helps match lost items. Always respond with valid JSON."},
        {"role": "user", "content": prompt}
    ], {"type": "json_object"})
    
    if response:
        try:
            result = json.loads(response)
            return {
                "success": True,
                "analysis": result,
                "model_used": SAIA_MODEL
            }
        except json.JSONDecodeError:
            pass

    # Fallback analysis
    return {
        "success": False,
        "analysis": {
            "extracted_keywords": [name.lower(), category.lower()] if name and category else ["item"],
            "item_type": category or "unknown",
            "unique_identifiers": [],
            "color": "unknown",
            "brand": "unknown",
            "location_hint": "unknown",
            "confidence": 0.0
        },
        "model_used": SAIA_MODEL,
        "note": "AI analysis not available - no API key configured"
    }


# ==================== LIGHTWEIGHT MATCHING FALLBACK ====================

# Words that carry no matching signal on their own. Colours, brands and object
# nouns are deliberately kept: they are exactly what makes two reports related.
_STOPWORDS = {
    "the", "a", "an", "and", "or", "of", "in", "on", "at", "to", "for", "with",
    "my", "it", "its", "is", "was", "were", "be", "been", "i", "we", "you", "he",
    "she", "they", "this", "that", "these", "those", "some", "any", "near", "by",
    "from", "about", "there", "here", "has", "have", "had", "but", "so", "if",
    "then", "than", "as", "do", "did", "does", "not", "no", "yes", "very",
    "lost", "found", "item", "items", "something", "someone", "please", "help",
}


def _keywords(text: Any) -> set:
    """Lowercase word tokens with stopwords and punctuation removed."""
    if not text:
        return set()
    tokens = re.findall(r"[a-z0-9]+", str(text).lower())
    return {token for token in tokens if len(token) > 1 and token not in _STOPWORDS}


def _category_parts(category: Any) -> set:
    """"Wallet/ID" -> {"wallet", "id"} so composite categories still compare."""
    if not category:
        return set()
    return {part for part in re.split(r"[^a-z0-9]+", str(category).lower()) if part}


def _jaccard(left: set, right: set) -> float:
    """Overlap ratio between two token sets (0.0 - 1.0)."""
    if not left or not right:
        return 0.0
    union = left | right
    if not union:
        return 0.0
    return len(left & right) / len(union)


def _analysis_keywords(item: Dict[str, Any]) -> set:
    """Keywords the AI extracted earlier for this item, if any."""
    analysis = (item.get("ai_analysis") or {}).get("analysis") or {}
    keywords = analysis.get("extracted_keywords") or []
    tokens = set()
    for keyword in keywords:
        tokens |= _keywords(keyword)
    return tokens


def looks_related(lost_item: Dict[str, Any], found_item: Dict[str, Any]) -> bool:
    """Cheap pre-check so broad sweeps only score plausible pairs.

    A pair is worth scoring when the two reports share a category, share a place
    or share at least one meaningful word. This keeps /api/matches fast and, when
    an API key is configured, keeps the number of AI calls small.
    """
    if _category_parts(lost_item.get("category")) & _category_parts(found_item.get("category")):
        return True

    if _keywords(lost_item.get("location")) & _keywords(found_item.get("location")):
        return True

    lost_words = (
        _keywords(lost_item.get("name"))
        | _keywords(lost_item.get("description"))
        | _analysis_keywords(lost_item)
    )
    found_words = (
        _keywords(found_item.get("name"))
        | _keywords(found_item.get("description"))
        | _analysis_keywords(found_item)
    )
    return bool(lost_words & found_words)


def _heuristic_match(found_item: Dict[str, Any], lost_item: Dict[str, Any]) -> Dict[str, Any]:
    """Deterministic comparison used when the AI service is unavailable.

    Scores category, place and wording overlap so the app still surfaces
    plausible matches when no SAIA_API_KEY is configured (or the API is down).
    """
    score = 0.0
    similarities = []
    differences = []

    lost_category = _category_parts(lost_item.get("category"))
    found_category = _category_parts(found_item.get("category"))
    if lost_category and found_category:
        if lost_category & found_category:
            score += 0.30
            similarities.append("Same category: " + str(found_item.get("category", "")))
        else:
            differences.append(
                "Different categories: %s vs %s"
                % (lost_item.get("category", "unknown"), found_item.get("category", "unknown"))
            )

    lost_place = _keywords(lost_item.get("location"))
    found_place = _keywords(found_item.get("location"))
    place_ratio = _jaccard(lost_place, found_place)
    if place_ratio:
        score += 0.20 * place_ratio
        if place_ratio >= 0.99:
            similarities.append("Same place: " + str(found_item.get("location", "")))
        else:
            similarities.append(
                "Nearby places: %s / %s"
                % (lost_item.get("location", "unknown"), found_item.get("location", "unknown"))
            )
    elif lost_place or found_place:
        differences.append("Reported in different places")

    lost_name = _keywords(lost_item.get("name"))
    found_name = _keywords(found_item.get("name"))
    name_ratio = _jaccard(lost_name, found_name)
    score += 0.25 * name_ratio

    lost_words = _keywords(lost_item.get("description"))
    found_words = _keywords(found_item.get("description"))
    score += 0.15 * _jaccard(lost_words, found_words)
    score += 0.10 * _jaccard(_analysis_keywords(lost_item), _analysis_keywords(found_item))

    shared_words = (lost_name | lost_words) & (found_name | found_words)
    if shared_words:
        similarities.append("Both mention: " + ", ".join(sorted(shared_words)[:3]))
    shared_name = lost_name & found_name
    if shared_name:
        similarities.append("Similar name: " + ", ".join(sorted(shared_name)[:3]))

    only_lost = (lost_name | lost_words) - (found_name | found_words)
    if only_lost:
        differences.append("Only in the lost report: " + ", ".join(sorted(only_lost)[:3]))

    score = min(round(score, 2), 1.0)
    is_match = score >= 0.55

    if is_match:
        reason = "Shared details line up (%s)." % (
            ", ".join(sorted(shared_words)[:3]) if shared_words else "same category"
        )
    else:
        reason = "Not enough shared detail to call this a match yet."

    return {
        "success": True,
        "match": {
            "is_match": is_match,
            "match_score": score,
            "match_reason": reason,
            "key_similarities": similarities[:4],
            "key_differences": differences[:4],
            "confidence": round(min(0.85, 0.35 + score * 0.5), 2),
        },
        "model_used": "keyword-heuristic",
        "note": "AI matching unavailable - used keyword fallback",
    }


def score_match_heuristic(
    found_item: Dict[str, Any],
    lost_item: Dict[str, Any]
) -> Dict[str, Any]:
    """Score a pair without calling the AI service.

    Used for two things: as the ranking pass of broad sweeps (``GET
    /api/matches``) before the best candidates are sent to the AI, and as the
    fallback when no SAIA_API_KEY is configured or the API call fails. The
    result has the same shape as calculate_match_score(), so callers can treat
    both the same way.
    """
    return _heuristic_match(found_item, lost_item)


def calculate_match_score(
    found_item: Dict[str, Any],
    lost_item: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Calculate how well a found item matches a lost item using AI comparison.
    
    Returns:
    - match_score: 0-1 score
    - match_reason: Explanation of why they match
    - confidence: AI confidence in the match
    """
    
    found_analysis = found_item.get("ai_analysis", {})
    lost_analysis = lost_item.get("ai_analysis", {})
    
    prompt = f"""You are an AI assistant matching lost and found items.

LOST ITEM:
- Name: {lost_item.get('name', 'Unknown')}
- Description: {lost_item.get('description', 'N/A')}
- Category: {lost_item.get('category', 'Unknown')}
- Location: {lost_item.get('location', 'Unknown')}
- AI Analysis: {json.dumps(lost_analysis.get('analysis', {}), indent=2)}

FOUND ITEM:
- Name: {found_item.get('name', 'Unknown')}
- Description: {found_item.get('description', 'N/A')}
- Category: {found_item.get('category', 'Unknown')}
- Location: {found_item.get('location', 'Unknown')}
- AI Analysis: {json.dumps(found_analysis.get('analysis', {}), indent=2)}

Compare these items and determine if they could be the same object.
Return a JSON object with:
{{
    "is_match": true/false,
    "match_score": 0.0-1.0,
    "match_reason": "brief explanation of why they match or don't match",
    "key_similarities": ["list of matching characteristics"],
    "key_differences": ["list of differences"],
    "confidence": 0.0-1.0
}}

Return ONLY valid JSON."""

    response = call_saia_api([
        {"role": "system", "content": "You are an AI assistant that matches lost and found items. Always respond with valid JSON."},
        {"role": "user", "content": prompt}
    ], {"type": "json_object"})
    
    if response:
        try:
            result = json.loads(response)
            return {
                "success": True,
                "match": result,
                "model_used": SAIA_MODEL
            }
        except json.JSONDecodeError:
            pass

    # Fallback matching logic: no API key, API outage or malformed AI response.
    # The keyword heuristic keeps the matcher useful without an API key instead
    # of returning a flat 0.0 for every pair.
    return _heuristic_match(found_item, lost_item)


def get_or_analyze_found_item(found_item: Dict[str, Any]) -> Dict[str, Any]:
    """Get existing AI analysis or perform new analysis on a found item."""
    if found_item.get("ai_analysis") and found_item["ai_analysis"].get("analysis"):
        return found_item
    
    image_url = found_item.get("image_url")
    description = found_item.get("description", "")
    name = found_item.get("name", "")
    
    analysis = analyze_found_item_image(image_url, description, name)
    found_item["ai_analysis"] = analysis
    return found_item


def get_or_analyze_lost_item(lost_item: Dict[str, Any]) -> Dict[str, Any]:
    """Get existing AI analysis or perform new analysis on a lost item."""
    if lost_item.get("ai_analysis") and lost_item["ai_analysis"].get("analysis"):
        return lost_item
    
    description = lost_item.get("description", "")
    name = lost_item.get("name", "")
    category = lost_item.get("category", "")
    
    analysis = analyze_lost_item_description(description, name, category)
    lost_item["ai_analysis"] = analysis
    return lost_item
