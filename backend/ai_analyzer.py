"""
Lost and Found Matcher - AI Analysis Module

Talks to the SAIA chat-completions API (OpenAI-compatible) to:
  * read a found/lost item photo and extract colours, brand, marks and other
    identifying details,
  * turn a text description into matching keywords,
  * score how likely a lost report and a found report are the same object.

The module is deliberately defensive: any provider hiccup must degrade to the
keyword heuristic, never crash a request, and never silently report a 0%
confidence as if the model had answered.
"""

import hashlib
import os
import json
import re
from typing import Any, Dict, List, Optional

import requests

# ==================== API CONFIGURATION ====================

# The service is OpenAI-compatible. Set SAIA_API_URL to either the full
# chat-completions endpoint or just the base URL from your provider's docs
# ("https://host" or "https://host/v1"); the missing part is appended for you.
#
# The SAIA (Saxon AI / Academic Cloud) OpenAI-compatible base is
# https://chat-ai.academiccloud.de/v1. The old placeholder host api.saia.com is
# NOT the API: it answers every request with HTTP 404 "Resource not found",
# which surfaced to users as "AI analysis failed: HTTP 404 resource not found".
DEFAULT_SAIA_API_URL = "https://chat-ai.academiccloud.de/v1/chat/completions"

# Must match the exact model id in your SAIA catalogue. A wrong id makes every
# call fail, which the UI used to show as a 0% confidence score.
DEFAULT_SAIA_MODEL = "deepseek-v4.1-flash-1017"

# Env var names accepted for the key, in priority order. Dashboards and docs
# disagree on the name, and "my key is set but the app says it is not" is
# almost always a naming difference rather than a missing value.
_KEY_ENV_NAMES = ("SAIA_API_KEY", "SAIA_API_TOKEN", "SAIA_TOKEN", "SAIA_KEY")

# Values that mean "nothing was filled in". backend/.env ships with a
# placeholder, and copying it into a dashboard does not make it a real key.
_PLACEHOLDER_VALUES = {
    "your-saia-api-key-here", "your-api-key-here", "your-api-key", "apikey",
    "api-key", "changeme", "change-me", "replace-me", "todo", "none", "null",
    "undefined",
}


def _clean_value(raw: Optional[str]) -> Optional[str]:
    """Strip noise that survives a copy/paste into an env var.

    Dashboards make it easy to paste `SAIA_API_KEY=abc` or `"Bearer abc"` into
    the *value* field, and a stray quote or newline turns a valid key into an
    authentication failure. Returns None when nothing usable is left.
    """
    if raw is None:
        return None

    value = raw.strip().strip('"').strip("'").strip()

    # `SAIA_API_KEY=abc` pasted into the value field.
    if "=" in value:
        prefix, _, rest = value.partition("=")
        if prefix.strip().upper().replace(" ", "_") in _KEY_ENV_NAMES:
            value = rest.strip().strip('"').strip("'").strip()

    # `Bearer abc` pasted from a curl example.
    for scheme in ("Bearer ", "bearer ", "Token ", "token "):
        if value.startswith(scheme):
            value = value[len(scheme):].strip()
            break

    if not value or value.lower() in _PLACEHOLDER_VALUES:
        return None
    return value


def _setting(name: str) -> Optional[str]:
    return _clean_value(os.environ.get(name))


def _api_key_and_source():
    """Return (key, env var name) for the first configured key, else (None, None)."""
    for name in _KEY_ENV_NAMES:
        value = _setting(name)
        if value:
            return value, name
    return None, None


def _api_key() -> Optional[str]:
    return _api_key_and_source()[0]


def _normalize_api_url(raw: Optional[str]) -> str:
    """Turn whatever was configured into a chat-completions endpoint."""
    url = (raw or "").strip().strip('"').strip("'").rstrip("/")
    if not url:
        return DEFAULT_SAIA_API_URL

    lowered = url.lower()
    if lowered.endswith("/chat/completions"):
        return url
    if lowered.endswith("/v1"):
        return f"{url}/chat/completions"
    return f"{url}/v1/chat/completions"


def _api_url() -> str:
    return _normalize_api_url(os.environ.get("SAIA_API_URL"))


def _model() -> str:
    return _setting("SAIA_MODEL") or DEFAULT_SAIA_MODEL


def _timeout() -> float:
    raw = _setting("SAIA_TIMEOUT")
    try:
        return float(raw) if raw else 60.0
    except ValueError:
        return 60.0


def _max_tokens() -> Optional[int]:
    raw = _setting("SAIA_MAX_TOKENS")
    return int(raw) if raw and raw.isdigit() else None


def _temperature() -> Optional[float]:
    raw = _setting("SAIA_TEMPERATURE")
    try:
        return float(raw) if raw else None
    except ValueError:
        return None


# Why the last call failed, so the UI can explain a keyword fallback instead of
# just assuming the key is missing.
_LAST_ERROR: Optional[str] = None
_LAST_STATUS: Optional[int] = None


def _redact(text: Optional[str]) -> Optional[str]:
    """Remove the API key from a message before it is logged or returned."""
    key = _api_key()
    if key and text and key in text:
        return text.replace(key, "***")
    return text


def _set_last_error(error: Optional[str], status: Optional[int] = None) -> None:
    global _LAST_ERROR, _LAST_STATUS
    _LAST_ERROR = _redact(error)
    _LAST_STATUS = status if error else None


def last_error() -> Optional[str]:
    """The error from the most recent API call, if it failed."""
    return _LAST_ERROR


def last_status() -> Optional[int]:
    """HTTP status of the most recent API call, if it returned one."""
    return _LAST_STATUS


def ai_available() -> bool:
    """Whether an API key is configured, i.e. AI calls can be made."""
    return bool(_api_key())


def _headers() -> Dict[str, str]:
    return {
        "Authorization": f"Bearer {_api_key()}",
        "Content-Type": "application/json",
    }


def get_headers():
    """Backwards-compatible accessor: API headers, or None without a key."""
    return _headers() if _api_key() else None


_HINT_BY_STATUS = {
    400: "The request was rejected (400). Check SAIA_MODEL: an unknown model id fails here.",
    401: "The API key was rejected (401). Re-copy it into the deployment environment.",
    403: "The key is valid but not allowed to use this endpoint or model (403).",
    404: "The endpoint was not found (404). Set SAIA_API_URL to your SAIA base URL such as "
         "https://chat-ai.academiccloud.de/v1 (the built-in default already points there).",
    422: "The request was rejected (422). Check SAIA_MODEL and the endpoint URL.",
    429: "The API is rate limiting requests (429). Try again later.",
    500: "The API returned a server error (500). Try again later.",
}


def _status_hint(status: Optional[int], error: Optional[str]) -> Optional[str]:
    """Plain-language advice for a failed call."""
    if status in _HINT_BY_STATUS:
        return _HINT_BY_STATUS[status]

    if not error:
        return None

    lowered = error.lower()
    if any(
        word in lowered
        for word in ("name or service not known", "getaddrinfo", "failed to resolve",
                     "nodename nor servname", "name resolution")
    ):
        return "The host in SAIA_API_URL does not exist. Copy the base URL from your provider's docs."
    if "timed out" in lowered or "timeout" in lowered:
        return "The API did not answer in time. Raise SAIA_TIMEOUT."
    if "certificate" in lowered or "ssl" in lowered:
        return "The TLS handshake failed. Check the scheme and host of SAIA_API_URL."
    if "connection" in lowered:
        return "Could not connect. Check SAIA_API_URL."
    return None


def _key_fingerprint(key: Optional[str]) -> Optional[str]:
    """Short, non-reversible id for the configured key.

    Lets an operator confirm *which* key the server loaded without exposing it:
    the same key always produces the same fingerprint.
    """
    if not key:
        return None
    return hashlib.sha256(key.encode("utf-8")).hexdigest()[:12]


def ai_status(probe: bool = False) -> Dict[str, Any]:
    """Describe how the AI service is configured (safe to expose publicly).

    Never includes the key itself: only whether one was found, which env var it
    came from, its length and a non-reversible fingerprint. ``probe=True`` also
    makes one tiny real request, so a wrong URL or model id becomes visible.
    """
    key, source = _api_key_and_source()
    status: Dict[str, Any] = {
        "configured": bool(key),
        "key_env": source,
        "key_length": len(key) if key else 0,
        "key_fingerprint": _key_fingerprint(key),
        "url": _api_url(),
        "url_is_default": _setting("SAIA_API_URL") is None,
        "model": _model(),
        "model_is_default": _setting("SAIA_MODEL") is None,
        "timeout": _timeout(),
        "last_error": _LAST_ERROR,
        "last_status": _LAST_STATUS,
        "hint": _status_hint(_LAST_STATUS, _LAST_ERROR) if _LAST_ERROR else None,
    }

    if not probe:
        return status

    if not key:
        status["probe"] = {
            "ok": False,
            "status": None,
            "error": "No API key is visible to the server",
            "hint": "Set SAIA_API_KEY in the deployment environment, then redeploy.",
        }
        return status

    result = call_saia_api([
        {"role": "user", "content": "Reply with the JSON object {} and nothing else."},
    ])
    status["probe"] = {
        "ok": bool(result.get("ok")),
        "status": result.get("status"),
        "error": result.get("error"),
        "hint": None if result.get("ok") else _status_hint(result.get("status"), result.get("error")),
    }
    status["last_error"] = _LAST_ERROR
    status["last_status"] = _LAST_STATUS
    status["hint"] = _status_hint(_LAST_STATUS, _LAST_ERROR) if _LAST_ERROR else None
    return status


def _extract_content(payload: Optional[dict]) -> Optional[str]:
    """Pull the assistant text out of an OpenAI-style completion payload."""
    if not isinstance(payload, dict):
        return None
    choices = payload.get("choices") or []
    if not choices:
        return None
    message = choices[0].get("message") or {}
    content = message.get("content")
    if isinstance(content, list):
        parts = []
        for part in content:
            if isinstance(part, dict):
                parts.append(str(part.get("text") or ""))
            elif isinstance(part, str):
                parts.append(part)
        content = "".join(parts)
    if not content:
        content = message.get("reasoning_content") or ""
    if not isinstance(content, str):
        return None
    content = content.strip()
    return content or None


def _first_object(parsed: Any) -> Optional[dict]:
    if isinstance(parsed, dict):
        return parsed
    if isinstance(parsed, list) and parsed and isinstance(parsed[0], dict):
        return parsed[0]
    return None


def _parse_json_response(text: Optional[str]) -> Optional[dict]:
    """Best-effort JSON extraction.

    Models often wrap JSON in ``` fences or add a sentence of reasoning before
    the object. The old code called json.loads() straight on the raw text, so
    any wrapper turned a usable answer into a 0% fallback.
    """
    if not text:
        return None
    candidate = text.strip()
    fenced = re.search(r"```(?:json)?\s*(.+?)```", candidate, re.DOTALL | re.IGNORECASE)
    if fenced:
        candidate = fenced.group(1).strip()
    try:
        return _first_object(json.loads(candidate))
    except (json.JSONDecodeError, TypeError):
        pass
    for opener, closer in (("{", "}"), ("[", "]")):
        start = candidate.find(opener)
        end = candidate.rfind(closer)
        if start != -1 and end > start:
            try:
                return _first_object(json.loads(candidate[start:end + 1]))
            except (json.JSONDecodeError, TypeError):
                continue
    return None

def call_saia_api(messages: List[dict], response_format: Optional[dict] = None) -> Dict[str, Any]:
    """Call the SAIA chat-completions endpoint.

    Returns a small result dict so callers can tell *why* a call failed
    (missing key, HTTP error, empty content) instead of silently scoring 0.
    Every failure is remembered in ``last_error()`` so the UI can explain it.
    """
    if not _api_key():
        _set_last_error("No API key is configured for this deployment")
        return {"ok": False, "content": None, "error": "SAIA_API_KEY is not configured", "status": None}

    payload: Dict[str, Any] = {"model": _model(), "messages": messages}
    if response_format:
        payload["response_format"] = response_format
    max_tokens = _max_tokens()
    if max_tokens:
        payload["max_tokens"] = max_tokens
    temperature = _temperature()
    if temperature is not None:
        payload["temperature"] = temperature

    def _post(body: Dict[str, Any]):
        return requests.post(_api_url(), json=body, headers=_headers(), timeout=_timeout())

    try:
        response = _post(payload)
        # Some OpenAI-compatible backends (including several DeepSeek hosts)
        # reject `response_format`. Retry once without it before giving up.
        if response.status_code == 400 and "response_format" in (response.text or "").lower():
            payload.pop("response_format", None)
            response = _post(payload)

        if response.status_code >= 400:
            error = f"HTTP {response.status_code}: {(response.text or '')[:400]}"
            _set_last_error(error, response.status_code)
            return {
                "ok": False,
                "content": None,
                "error": error,
                "status": response.status_code,
            }

        try:
            data = response.json()
        except ValueError:
            _set_last_error("The API answer was not valid JSON", response.status_code)
            return {"ok": False, "content": None, "error": "Response was not valid JSON", "status": response.status_code}

        content = _extract_content(data)
        if not content:
            _set_last_error("The model returned no message content", response.status_code)
            return {"ok": False, "content": None, "error": "The model returned no message content", "status": response.status_code}

        _set_last_error(None)
        return {"ok": True, "content": content, "error": None, "status": response.status_code}
    except Exception as exc:  # network error, timeout, etc.
        _set_last_error(str(exc))
        print(f"SAIA API error: {exc}")
        return {"ok": False, "content": None, "error": str(exc), "status": None}


def _coerce_unit(value: Any, default: float = 0.0) -> float:
    """Coerce 0.8, "0.8", "80%", 80 or "high" into a clamped 0-1 float."""
    if value is None or isinstance(value, bool):
        return default
    if isinstance(value, (int, float)):
        number = float(value)
    else:
        raw = str(value)
        match = re.search(r"-?\d+(?:\.\d+)?", raw)
        if not match:
            return default
        number = float(match.group(0))
        if "%" in raw:
            number /= 100.0
    if 1.0 < number <= 100.0:  # "82" style percentages
        number /= 100.0
    return max(0.0, min(1.0, number))


def _as_list(value: Any) -> List[str]:
    """Normalise a value into a clean list of strings."""
    if value is None:
        return []
    if isinstance(value, str):
        parts = re.split(r"[;\n]|,\s*", value)
        return [part.strip() for part in parts if part.strip()]
    if isinstance(value, (list, tuple, set)):
        out: List[str] = []
        for item in value:
            if isinstance(item, (dict, list)):
                text = json.dumps(item, ensure_ascii=False) if item else ""
            else:
                text = str(item)
            text = text.strip()
            if text:
                out.append(text)
        return out
    text = str(value).strip()
    return [text] if text else []


def _as_text(value: Any, default: str = "unknown") -> str:
    if isinstance(value, (list, tuple)):
        joined = ", ".join(str(item).strip() for item in value if str(item).strip())
        return joined or default
    if value is None:
        return default
    text = str(value).strip()
    return text or default

def _image_part(image_url: str) -> dict:
    """OpenAI-style multimodal image part (works for data: and http(s) URLs)."""
    return {"type": "image_url", "image_url": {"url": image_url}}


def _user_message(prompt: str, image_url: Optional[str]) -> dict:
    """Build a user message, attaching the photo when one is available."""
    if not image_url:
        return {"role": "user", "content": prompt}
    return {
        "role": "user",
        "content": [
            {"type": "text", "text": prompt},
            _image_part(image_url),
        ],
    }


def _looks_like_image_error(error: Optional[str]) -> bool:
    if not error:
        return False
    lowered = error.lower()
    return any(
        word in lowered
        for word in ("image", "vision", "multimodal", "content type", "unsupported content")
    )


def _failure_note(error: Optional[str], status: Optional[int] = None) -> str:
    if not _api_key():
        return (
            "AI unavailable: no API key is visible to the server. "
            "Set SAIA_API_KEY in the deployment environment, then redeploy."
        )
    hint = _status_hint(status, error)
    if error:
        return f"AI call failed: {error}" + (f" — {hint}" if hint else "")
    return "AI call failed: the model did not return usable JSON."


def _normalize_found_analysis(raw: Optional[dict]) -> Dict[str, Any]:
    """Guarantee the exact shape the frontend expects, whatever the model sent."""
    raw = raw or {}
    return {
        "item_type": _as_text(raw.get("item_type"), "unknown"),
        "color": _as_text(raw.get("color", raw.get("colour")), "unknown"),
        "brand": _as_text(raw.get("brand"), "unknown"),
        "distinctive_features": _as_list(raw.get("distinctive_features")),
        "condition": _as_text(raw.get("condition"), "unknown"),
        "material": _as_text(raw.get("material"), "unknown"),
        "size_estimate": _as_text(raw.get("size_estimate", raw.get("size")), "unknown"),
        "confidence": _coerce_unit(raw.get("confidence"), 0.0),
    }


def _normalize_lost_analysis(raw: Optional[dict]) -> Dict[str, Any]:
    raw = raw or {}
    return {
        "extracted_keywords": _as_list(raw.get("extracted_keywords")),
        "item_type": _as_text(raw.get("item_type"), "unknown"),
        "unique_identifiers": _as_list(raw.get("unique_identifiers")),
        "color": _as_text(raw.get("color", raw.get("colour")), "unknown"),
        "brand": _as_text(raw.get("brand"), "unknown"),
        "location_hint": _as_text(raw.get("location_hint"), "unknown"),
        "confidence": _coerce_unit(raw.get("confidence"), 0.0),
    }

def analyze_found_item_image(
    image_url: Optional[str] = None,
    description: str = "",
    name: str = "",
    category: str = "",
) -> Dict[str, Any]:
    """Analyse a found item, using the photo when one is available.

    The photo is sent to the model as an OpenAI-style image part, so a
    vision-capable model can read colours, logos, wear and other details the
    text description leaves out. Without a photo it falls back to the text.
    """
    has_image = bool(image_url and str(image_url).strip())

    prompt = f"""You are an AI assistant analysing a FOUND item for a lost-and-found system.

Reported details:
- Name: {name or 'Not provided'}
- Category: {category or 'Not provided'}
- Description: {description or 'Not provided'}

{"A photo of the item is attached. Study it carefully." if has_image else "No photo is attached; use the text above."}

Describe only what you can actually see or read in the details. Be specific and
concrete (exact colours, brand text, logos, scratches, stickers, contents,
distinctive marks, size cues).

Return ONLY a JSON object with this shape:
{{
    "item_type": "specific object type (e.g. 'leather bifold wallet', 'umbrella')",
    "color": "dominant colour(s), e.g. 'black with red stitching'",
    "brand": "brand or logo text you can read, else 'unknown'",
    "distinctive_features": ["short list of identifying details"],
    "condition": "new/good/fair/poor/damaged",
    "material": "primary material if visible, else 'unknown'",
    "size_estimate": "small/medium/large/extra-large/unknown",
    "confidence": 0.0
}}
`confidence` is your certainty in THIS description (0 = guessing, 1 = clearly
visible). Do not invent details that are not present."""

    messages = [
        {
            "role": "system",
            "content": "You are a precise visual inspector for a lost-and-found service. Always answer with a single valid JSON object and no extra text.",
        },
        _user_message(prompt, image_url if has_image else None),
    ]

    result = call_saia_api(messages, {"type": "json_object"})

    # If the backend cannot accept images, retry once with text only so we
    # still extract what we can from the typed description.
    if not result["ok"] and has_image and _looks_like_image_error(result.get("error")):
        messages[1] = {"role": "user", "content": prompt + "\n\n(No image could be analysed; rely on the text.)"}
        result = call_saia_api(messages, {"type": "json_object"})
        has_image = False

    if result["ok"]:
        parsed = _parse_json_response(result["content"])
        if parsed is not None:
            return {
                "success": True,
                "analysis": _normalize_found_analysis(parsed),
                "model_used": _model(),
                "image_analyzed": has_image,
            }

    return {
        "success": False,
        "analysis": _normalize_found_analysis(None),
        "model_used": _model(),
        "image_analyzed": False,
        "note": _failure_note(result.get("error"), result.get("status")),
    }

def analyze_lost_item_description(
    description: str,
    name: str = "",
    category: str = "",
    image_url: Optional[str] = None,
) -> Dict[str, Any]:
    """Analyse a lost item report, using its photo too when one is available.

    Returns keywords, item type, unique identifiers, colour, brand and a
    location hint, all in the shape the frontend expects.
    """
    has_image = bool(image_url and str(image_url).strip())

    prompt = f"""You are an AI assistant preparing a LOST item report for matching.

Reported details:
- Name: {name or 'Not provided'}
- Category: {category or 'Not provided'}
- Description: {description or 'Not provided'}

{"A photo of the lost item is attached. Use it to fill in anything the text leaves out." if has_image else "No photo is attached; use the text above."}

Extract the details that will help find a match. Prefer concrete, distinguishing
facts (colours, brand, model, marks, stickers, contents, size).

Return ONLY a JSON object:
{{
    "extracted_keywords": ["concise search keywords"],
    "item_type": "categorised type",
    "unique_identifiers": ["distinguishing features"],
    "color": "colour(s) mentioned or visible",
    "brand": "brand if mentioned or visible, else 'unknown'",
    "location_hint": "where it may have been lost, else 'unknown'",
    "confidence": 0.0
}}
`confidence` (0-1) reflects how much reliable detail you had to work with."""

    messages = [
        {
            "role": "system",
            "content": "You are an assistant that prepares lost-item reports for matching. Always answer with a single valid JSON object and no extra text.",
        },
        _user_message(prompt, image_url if has_image else None),
    ]

    result = call_saia_api(messages, {"type": "json_object"})

    if not result["ok"] and has_image and _looks_like_image_error(result.get("error")):
        messages[1] = {"role": "user", "content": prompt + "\n\n(No image could be analysed; rely on the text.)"}
        result = call_saia_api(messages, {"type": "json_object"})

    if result["ok"]:
        parsed = _parse_json_response(result["content"])
        if parsed is not None:
            analysis = _normalize_lost_analysis(parsed)
            # Never leave the keyword list empty: fall back to the basics.
            if not analysis["extracted_keywords"]:
                basics = [part for part in (name, category, analysis["item_type"]) if part and part != "unknown"]
                analysis["extracted_keywords"] = _as_list(basics)
            return {
                "success": True,
                "analysis": analysis,
                "model_used": _model(),
                "image_analyzed": has_image,
            }

    return {
        "success": False,
        "analysis": _normalize_lost_analysis({
            "extracted_keywords": _as_list([name, category]),
            "item_type": category or "unknown",
        }),
        "model_used": _model(),
        "image_analyzed": False,
        "note": _failure_note(result.get("error"), result.get("status")),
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

def _normalize_match(raw: Optional[dict], found_item: Dict[str, Any], lost_item: Dict[str, Any]) -> Dict[str, Any]:
    """Guarantee the match shape the API/UI expects, whatever the model sent."""
    raw = raw or {}
    score = _coerce_unit(raw.get("match_score", raw.get("score")), 0.0)
    is_match = raw.get("is_match")
    if not isinstance(is_match, bool):
        is_match = score >= 0.55
    return {
        "is_match": is_match,
        "match_score": score,
        "match_reason": _as_text(raw.get("match_reason", raw.get("reason")), "No reason provided."),
        "key_similarities": _as_list(raw.get("key_similarities")),
        "key_differences": _as_list(raw.get("key_differences")),
        "confidence": _coerce_unit(raw.get("confidence"), score),
    }


def calculate_match_score(
    found_item: Dict[str, Any],
    lost_item: Dict[str, Any]
) -> Dict[str, Any]:
    """Ask the model how likely a found item is the lost item.

    Returns ``{"success", "match", "model_used"}`` where ``match`` holds
    ``is_match``, ``match_score`` (0-1), ``match_reason``, ``key_similarities``,
    ``key_differences`` and ``confidence``. If the model cannot be reached the
    keyword heuristic answers instead, so callers never see a flat 0.0.
    """
    if not _api_key():
        fallback = _heuristic_match(found_item, lost_item)
        fallback["note"] = _failure_note(None)
        fallback["fallback_reason"] = "not_configured"
        return fallback

    found_analysis = (found_item.get("ai_analysis") or {}).get("analysis") or {}
    lost_analysis = (lost_item.get("ai_analysis") or {}).get("analysis") or {}

    prompt = f"""You are an AI assistant deciding whether a FOUND item and a LOST
item are the same object.

LOST ITEM:
- Name: {lost_item.get('name', 'Unknown')}
- Description: {lost_item.get('description', 'N/A')}
- Category: {lost_item.get('category', 'Unknown')}
- Location: {lost_item.get('location', 'Unknown')}
- Extracted details: {json.dumps(lost_analysis, ensure_ascii=False)}

FOUND ITEM:
- Name: {found_item.get('name', 'Unknown')}
- Description: {found_item.get('description', 'N/A')}
- Category: {found_item.get('category', 'Unknown')}
- Location: {found_item.get('location', 'Unknown')}
- Extracted details: {json.dumps(found_analysis, ensure_ascii=False)}

Weigh type/category first, then colour, brand, distinctive features and place.
Conflicting hard facts (different colour, different brand, different object type)
must lower the score sharply. Missing details are neutral, not negative.

Return ONLY a JSON object:
{{
    "is_match": true/false,
    "match_score": 0.0,
    "match_reason": "one or two sentences explaining the decision",
    "key_similarities": ["matching characteristics"],
    "key_differences": ["conflicting characteristics"],
    "confidence": 0.0
}}
`match_score` and `confidence` are between 0 and 1."""

    result = call_saia_api([
        {
            "role": "system",
            "content": "You are a careful matching assistant for a lost-and-found service. Always answer with a single valid JSON object and no extra text.",
        },
        {"role": "user", "content": prompt},
    ], {"type": "json_object"})

    if result["ok"]:
        parsed = _parse_json_response(result["content"])
        if parsed is not None:
            return {
                "success": True,
                "match": _normalize_match(parsed, found_item, lost_item),
                "model_used": _model(),
            }

    # API outage, bad model id or unparseable answer: keep the app useful with
    # the deterministic heuristic instead of reporting a 0% score. The reason is
    # recorded so the API can explain it instead of guessing "not configured".
    fallback = _heuristic_match(found_item, lost_item)
    fallback["note"] = _failure_note(result.get("error"), result.get("status"))
    fallback["fallback_reason"] = "api_error"
    return fallback

def _analysis_usable(item: Dict[str, Any]) -> bool:
    """Whether a stored analysis is worth keeping.

    A failed or zero-confidence analysis used to be cached forever, so a single
    bad API call (wrong model id, outage) meant that item could never be
    re-analysed. Only successful, non-zero results are now treated as final.
    """
    analysis = item.get("ai_analysis")
    if not isinstance(analysis, dict) or not analysis.get("success"):
        return False
    details = analysis.get("analysis")
    if not isinstance(details, dict) or not details:
        return False
    return _coerce_unit(details.get("confidence"), 0.0) > 0.0


def get_or_analyze_found_item(found_item: Dict[str, Any]) -> Dict[str, Any]:
    """Return the found item with a stored analysis, re-analysing if unusable."""
    if _analysis_usable(found_item):
        return found_item

    analysis = analyze_found_item_image(
        image_url=found_item.get("image_url"),
        description=found_item.get("description", ""),
        name=found_item.get("name", ""),
        category=found_item.get("category", ""),
    )
    found_item["ai_analysis"] = analysis
    return found_item


def get_or_analyze_lost_item(lost_item: Dict[str, Any]) -> Dict[str, Any]:
    """Return the lost item with a stored analysis, re-analysing if unusable."""
    if _analysis_usable(lost_item):
        return lost_item

    analysis = analyze_lost_item_description(
        description=lost_item.get("description", ""),
        name=lost_item.get("name", ""),
        category=lost_item.get("category", ""),
        image_url=lost_item.get("image_url"),
    )
    lost_item["ai_analysis"] = analysis
    return lost_item


def __main__demo() -> None:  # pragma: no cover - manual smoke test
    """Print a quick summary so `python ai_analyzer.py` can verify config."""
    status = ai_status()
    model_note = "  (built-in default, set SAIA_MODEL)" if status["model_is_default"] else ""
    url_note = "  (built-in default, set SAIA_API_URL)" if status["url_is_default"] else ""
    print(f"SAIA model:  {status['model']}{model_note}")
    print(f"SAIA url:    {status['url']}{url_note}")
    if status["configured"]:
        print(f"API key set: True (from {status['key_env']}, {status['key_length']} chars)")
    else:
        print(f"API key set: False (no key in {', '.join(_KEY_ENV_NAMES)})")

    score = score_match_heuristic(
        {"name": "Black leather wallet", "category": "Wallet/ID", "location": "Library", "description": "Bifold with red stitching"},
        {"name": "Leather wallet", "category": "Wallet/ID", "location": "Library", "description": "Black wallet, red stitching, no cash"},
    )
    print("Heuristic score:", json.dumps(score["match"], indent=2))

    if status["configured"]:
        probe = ai_status(probe=True)["probe"]
        print("Live check:", "OK" if probe["ok"] else f"FAILED ({probe['error']})")
        if probe.get("hint"):
            print("Hint:", probe["hint"])


if __name__ == "__main__":  # pragma: no cover
    __main__demo()








