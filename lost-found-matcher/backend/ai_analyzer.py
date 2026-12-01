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
{
    "item_type": "specific category (e.g., 'backpack', 'wallet', 'phone', 'keys', 'umbrella')",
    "color": "dominant color(s)",
    "brand": "any visible brand (or 'unknown')",
    "distinctive_features": ["list of notable characteristics"],
    "condition": "good/fair/poor/damaged",
    "material": "primary material if visible",
    "size_estimate": "small/medium/large/extra-large",
    "confidence": 0.0-1.0
}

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
{
    "extracted_keywords": ["important keywords for searching"],
    "item_type": "categorized type",
    "unique_identifiers": ["distinguishing features"],
    "color": "mentioned colors",
    "brand": "mentioned brand if any",
    "location_hint": "where it might have been lost based on description",
    "confidence": 0.0-1.0
}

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
{
    "is_match": true/false,
    "match_score": 0.0-1.0,
    "match_reason": "brief explanation of why they match or don't match",
    "key_similarities": ["list of matching characteristics"],
    "key_differences": ["list of differences"],
    "confidence": 0.0-1.0
}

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

    # Fallback matching logic
    return {
        "success": False,
        "match": {
            "is_match": False,
            "match_score": 0.0,
            "match_reason": "AI matching not available - no API key configured",
            "key_similarities": [],
            "key_differences": [],
            "confidence": 0.0
        },
        "model_used": SAIA_MODEL
    }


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
