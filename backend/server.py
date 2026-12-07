"""
Lost and Found Matcher - Main API Server
Python Flask-based API server for the Lost and Found webapp.
"""

import os
import json
from datetime import datetime
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import HTTPException


def _load_env_file():
    """Populate os.environ from backend/.env for local runs.

    A host such as Render injects real environment variables, which always win:
    only names that are not already set are copied. Without this the documented
    `.env` workflow silently did nothing, because nothing ever read the file.
    """
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
    try:
        with open(path, "r", encoding="utf-8") as handle:
            for line in handle:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, _, value = line.partition("=")
                key = key.strip()
                value = value.strip().strip('"').strip("'")
                if key and key not in os.environ:
                    os.environ[key] = value
    except OSError:
        # No .env is the normal case in production.
        pass


_load_env_file()

# Import backend modules
from lost_found_db import (
    read_db, write_db, save_found_item, save_lost_item,
    get_found_items, get_lost_items, get_item_by_id,
    update_item_status, filter_found_items, filter_lost_items, add_match
)
from ai_analyzer import (
    analyze_found_item_image, analyze_lost_item_description,
    calculate_match_score, get_or_analyze_found_item, get_or_analyze_lost_item,
    looks_related, score_match_heuristic, ai_available, ai_status, last_error
)

# Build the absolute path to dist folder relative to this file's location
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATIC_DIR = os.path.join(BASE_DIR, "dist")

app = Flask(__name__, static_folder=STATIC_DIR, static_url_path="")
CORS(app)

# Category options
CATEGORIES = [
    "Electronics", "Wallet/ID", "Clothing", "Keys", "Umbrella",
    "Bags/Backpacks", "Jewelry", "Documents", "Other"
]


def _safe_analysis(func, *args, **kwargs):
    """Run an AI analysis step without ever failing the whole request.

    The AI layer talks to an external service and builds prompts dynamically,
    so a bug or outage there must not turn a successful report into a 500.
    Returns None when the step fails.
    """
    try:
        return func(*args, **kwargs)
    except Exception:
        app.logger.exception(
            "AI analysis step failed: %s", getattr(func, "__name__", repr(func))
        )
        return None


def _store_analysis(item):
    """Persist a refreshed ai_analysis back into the JSON database.

    Re-analysis is expensive (one API call per item), so a result that changed
    is written back instead of being recomputed on every request.
    """
    item_id = item.get("id")
    if not item_id:
        return

    db = read_db()
    for key in ("found_items", "lost_items"):
        for stored in db.get(key, []):
            if stored.get("id") == item_id:
                stored["ai_analysis"] = item.get("ai_analysis", {})
                write_db(db)
                return


def _ensure_analysis(func, item):
    """Return the item with a usable analysis, saving only real changes.

    `func` is get_or_analyze_found_item/get_or_analyze_lost_item, which re-runs
    the analysis when the stored one failed. Failed analyses are deliberately
    retried, so the write-back has to be conditional to avoid pointless disk
    churn on every read.
    """
    before = json.dumps(item.get("ai_analysis") or {}, sort_keys=True, default=str)
    updated = _safe_analysis(func, item) or item
    after = json.dumps(updated.get("ai_analysis") or {}, sort_keys=True, default=str)

    if after != before:
        _store_analysis(updated)

    return updated


@app.route("/api/health", methods=["GET"])
def health_check():
    """Health check endpoint, including whether the AI service is wired up."""
    return jsonify({
        "status": "ok",
        "timestamp": datetime.utcnow().isoformat(),
        "ai": ai_status()
    })


@app.route("/api/ai-status", methods=["GET"])
def ai_status_route():
    """Report how the AI service is configured (safe: no key is ever returned).

    GET /api/ai-status          -> configuration only, no network call
    GET /api/ai-status?probe=1  -> also makes one tiny request to the API

    This is the endpoint to open when the UI says the AI is unavailable: it
    shows whether the running process can see a key, which env var it came
    from, the endpoint and model in use, and the reason the last call failed.
    """
    probe = request.args.get("probe", "").strip().lower() in {"1", "true", "yes", "on"}
    return jsonify(ai_status(probe=probe))


@app.route("/api/categories", methods=["GET"])
def get_categories():
    """Get list of available categories."""
    return jsonify({"categories": CATEGORIES})


# ==================== FOUND ITEMS ====================

@app.route("/api/found-items", methods=["GET"])
def list_found_items():
    """List all found items with optional filters."""
    location = request.args.get("location")
    category = request.args.get("category")
    status = request.args.get("status", "unclaimed")
    
    items = filter_found_items(
        location=location,
        category=category,
        status=status
    )
    
    return jsonify({"items": items})


@app.route("/api/found-items", methods=["POST"])
def create_found_item():
    """Create a new found item report."""
    data = request.get_json()
    
    if not data:
        return jsonify({"error": "No data provided"}), 400
    
    required_fields = ["name", "location", "description", "category"]
    for field in required_fields:
        if field not in data:
            return jsonify({"error": f"Missing required field: {field}"}), 400
    
    item = save_found_item(
        name=data["name"],
        location=data["location"],
        description=data.get("description", ""),
        category=data["category"],
        image_url=data.get("image_url"),
        found_date=data.get("found_date"),
        status=data.get("status", "unclaimed")
    )
    
    # Perform AI analysis on the found item. This must never fail the report:
    # the item is already saved and the client needs a JSON response.
    analysis = _safe_analysis(
        analyze_found_item_image,
        image_url=item.get("image_url"),
        description=item.get("description", ""),
        name=item.get("name", ""),
        category=item.get("category", "")
    )
    if analysis:
        item["ai_analysis"] = analysis
    
    # Update the item with analysis
    db = read_db()
    for i, found_item in enumerate(db["found_items"]):
        if found_item["id"] == item["id"]:
            db["found_items"][i] = item
            break
    write_db(db)
    
    return jsonify({"item": item, "message": "Found item created successfully"}), 201


@app.route("/api/found-items/<item_id>", methods=["GET"])
def get_found_item(item_id):
    """Get a specific found item by ID."""
    item = get_item_by_id(item_id)
    if not item:
        return jsonify({"error": "Item not found"}), 404
    
    # Ensure AI analysis exists
    item = _ensure_analysis(get_or_analyze_found_item, item)
    
    return jsonify({"item": item})


@app.route("/api/found-items/<item_id>/analyze", methods=["POST"])
def analyze_found_item(item_id):
    """Trigger AI analysis for a found item."""
    item = get_item_by_id(item_id)
    if not item:
        return jsonify({"error": "Item not found"}), 404
    
    analysis = _safe_analysis(
        analyze_found_item_image,
        image_url=item.get("image_url"),
        description=item.get("description", ""),
        name=item.get("name", ""),
        category=item.get("category", "")
    )
    if analysis is None:
        return jsonify({"error": "AI analysis failed"}), 500
    item["ai_analysis"] = analysis
    
    # Update the item
    db = read_db()
    for i, found_item in enumerate(db["found_items"]):
        if found_item["id"] == item_id:
            db["found_items"][i] = item
            break
    write_db(db)
    
    return jsonify({"item": item, "analysis": analysis})


# ==================== LOST ITEMS ====================

@app.route("/api/lost-items", methods=["GET"])
def list_lost_items():
    """List all lost items with optional filters."""
    location = request.args.get("location")
    category = request.args.get("category")
    status = request.args.get("status", "unclaimed")
    
    items = filter_lost_items(
        location=location,
        category=category,
        status=status
    )
    
    return jsonify({"items": items})


@app.route("/api/lost-items", methods=["POST"])
def create_lost_item():
    """Create a new lost item report."""
    data = request.get_json()
    
    if not data:
        return jsonify({"error": "No data provided"}), 400
    
    required_fields = ["name", "location", "description", "category"]
    for field in required_fields:
        if field not in data:
            return jsonify({"error": f"Missing required field: {field}"}), 400
    
    item = save_lost_item(
        name=data["name"],
        location=data["location"],
        description=data.get("description", ""),
        category=data["category"],
        image_url=data.get("image_url"),
        lost_date=data.get("lost_date"),
        status=data.get("status", "unclaimed")
    )
    
    # Perform AI analysis on the lost item (never fatal for the request). The
    # photo is passed along when the reporter attached one, so the model can
    # read details the text leaves out.
    analysis = _safe_analysis(
        analyze_lost_item_description,
        description=item.get("description", ""),
        name=item.get("name", ""),
        category=item.get("category", ""),
        image_url=item.get("image_url")
    )
    if analysis:
        item["ai_analysis"] = analysis
    
    # Update the item with analysis
    db = read_db()
    for i, lost_item in enumerate(db["lost_items"]):
        if lost_item["id"] == item["id"]:
            db["lost_items"][i] = item
            break
    write_db(db)
    
    return jsonify({"item": item, "message": "Lost item created successfully"}), 201


@app.route("/api/lost-items/<item_id>", methods=["GET"])
def get_lost_item(item_id):
    """Get a specific lost item by ID."""
    item = get_item_by_id(item_id)
    if not item:
        return jsonify({"error": "Item not found"}), 404
    
    # Ensure AI analysis exists
    item = _ensure_analysis(get_or_analyze_lost_item, item)
    
    return jsonify({"item": item})


@app.route("/api/lost-items/<item_id>/analyze", methods=["POST"])
def analyze_lost_item(item_id):
    """Trigger AI analysis for a lost item."""
    item = get_item_by_id(item_id)
    if not item:
        return jsonify({"error": "Item not found"}), 404
    
    analysis = _safe_analysis(
        analyze_lost_item_description,
        description=item.get("description", ""),
        name=item.get("name", ""),
        category=item.get("category", ""),
        image_url=item.get("image_url")
    )
    if analysis is None:
        return jsonify({"error": "AI analysis failed"}), 500
    item["ai_analysis"] = analysis
    
    # Update the item
    db = read_db()
    for i, lost_item in enumerate(db["lost_items"]):
        if lost_item["id"] == item_id:
            db["lost_items"][i] = item
            break
    write_db(db)
    
    return jsonify({"item": item, "analysis": analysis})


# ==================== MATCHING ====================

@app.route("/api/match", methods=["POST"])
def find_matches():
    """
    Find potential matches between lost and found items.
    
    Request body:
    {
        "lost_item_id": "id",
        "found_item_id": "id" (optional, if not provided, compare against all)
    }
    """
    data = request.get_json() or {}
    
    lost_id = data.get("lost_item_id")
    found_id = data.get("found_item_id")
    
    if not lost_id:
        return jsonify({"error": "lost_item_id is required"}), 400
    
    lost_item = get_item_by_id(lost_id)
    if not lost_item:
        return jsonify({"error": "Lost item not found"}), 404

    # Make sure the lost report has usable extracted details to compare
    # against. A stored failure is retried here instead of being reused.
    lost_item = _ensure_analysis(get_or_analyze_lost_item, lost_item)

    # Get found items to compare against
    if found_id:
        found_items = [get_item_by_id(found_id)]
        if not found_items[0]:
            return jsonify({"error": "Found item not found"}), 404
    else:
        # Compare against all unclaimed found items in same location/category
        lost_location = lost_item.get("location", "").lower()
        lost_category = lost_item.get("category", "").lower()
        
        found_items = [
            item for item in get_found_items()
            if item.get("status", "unclaimed").lower() == "unclaimed"
            and (item.get("location", "").lower() == lost_location or not lost_location)
            and (item.get("category", "").lower() == lost_category or not lost_category)
        ]

    # A stored failure means the photo was never actually read, which would hide
    # colours and marks from the comparison, so refresh those before scoring.
    found_items = [
        _ensure_analysis(get_or_analyze_found_item, item) for item in found_items
    ]
    
    # Perform AI matching for each found item
    matches = []
    for found_item in found_items:
        match_result = _safe_analysis(calculate_match_score, found_item, lost_item)
        if not match_result:
            continue

        if match_result.get("match", {}).get("is_match", False) or match_result.get("match", {}).get("match_score", 0) > 0.3:
            matches.append({
                "found_item": found_item,
                "lost_item": lost_item,
                "match_score": match_result["match"]["match_score"],
                "match_reason": match_result["match"]["match_reason"],
                "key_similarities": match_result["match"].get("key_similarities", []),
                "key_differences": match_result["match"].get("key_differences", []),
                "confidence": match_result["match"]["confidence"]
            })
    
    # Sort by match score (highest first)
    matches.sort(key=lambda x: x["match_score"], reverse=True)
    
    return jsonify({
        "lost_item": lost_item,
        "matches": matches,
        "total_matches": len(matches),
        "ai": ai_status()
    })


@app.route("/api/match/all", methods=["POST"])
def find_all_matches():
    """
    Find all potential matches for a lost item against all unclaimed found items.
    """
    data = request.get_json() or {}
    
    lost_id = data.get("lost_item_id")
    if not lost_id:
        return jsonify({"error": "lost_item_id is required"}), 400
    
    lost_item = get_item_by_id(lost_id)
    if not lost_item:
        return jsonify({"error": "Lost item not found"}), 404
    
    # Make sure the lost report has usable extracted details to compare
    # against. A stored failure is retried here instead of being reused.
    lost_item = _ensure_analysis(get_or_analyze_lost_item, lost_item)
    
    # Get all unclaimed found items
    found_items = [
        item for item in get_found_items()
        if item.get("status", "unclaimed").lower() == "unclaimed"
    ]
    
    # Perform AI matching
    matches = []
    for found_item in found_items:
        match_result = _safe_analysis(calculate_match_score, found_item, lost_item)
        if not match_result:
            continue

        if match_result.get("match", {}).get("is_match", False) or match_result.get("match", {}).get("match_score", 0) > 0.25:
            matches.append({
                "found_item": found_item,
                "lost_item": lost_item,
                "match_score": match_result["match"]["match_score"],
                "match_reason": match_result["match"]["match_reason"],
                "key_similarities": match_result["match"].get("key_similarities", []),
                "key_differences": match_result["match"].get("key_differences", []),
                "confidence": match_result["match"]["confidence"]
            })
    
    # Sort by match score
    matches.sort(key=lambda x: x["match_score"], reverse=True)
    
    return jsonify({
        "lost_item": lost_item,
        "matches": matches,
        "total_found_items": len(found_items),
        "total_matches": len(matches),
        "ai": ai_status()
    })


# ==================== ALL MATCHES (BROWSE VIEW) ====================

# Upper bound on how many item pairs a single sweep will consider. Without an
# API key the comparison is pure string work and cheap; with a key every pair
# would be an AI call, so the cap keeps the sweep inside the request timeout.
MAX_MATCH_PAIRS = int(os.environ.get("MAX_MATCH_PAIRS", "60"))

# How many of the best candidates the sweep re-scores with the AI model when a
# SAIA_API_KEY is configured. The heuristic ranks the candidates first and the
# AI writes the final score/reason for the top ones, so matches come from the
# AI without spending one API call per pair.
MATCHES_AI_LIMIT = int(os.environ.get("MATCHES_AI_LIMIT", "6"))

# "auto" (default) uses the AI whenever SAIA_API_KEY is set; 0/1 forces it off/on.
_matches_ai_setting = os.environ.get("MATCHES_USE_AI", "auto").strip().lower()
MATCHES_USE_AI = (
    None
    if _matches_ai_setting in {"", "auto"}
    else _matches_ai_setting in {"1", "true", "yes", "on"}
)


def _matches_use_ai() -> bool:
    """Whether this sweep should spend AI calls (auto-detected by default)."""
    if MATCHES_USE_AI is not None:
        return MATCHES_USE_AI
    return ai_available()


def _as_score(value) -> float:
    """Coerce a match score coming from JSON/AI into a 0-1 float."""
    try:
        return max(0.0, min(1.0, float(value)))
    except (TypeError, ValueError):
        return 0.0


def _match_entry(found_item, lost_item, match_result):
    """Turn a scorer result into the JSON shape the UI expects, or None."""
    if not match_result:
        return None

    details = match_result.get("match", {}) or {}
    score = _as_score(details.get("match_score", 0))

    if not (details.get("is_match", False) or score > 0.25):
        return None

    return {
        "found_item": found_item,
        "lost_item": lost_item,
        "match_score": score,
        "match_reason": details.get("match_reason", ""),
        "key_similarities": details.get("key_similarities", []) or [],
        "key_differences": details.get("key_differences", []) or [],
        "confidence": _as_score(details.get("confidence", 0)),
        "model_used": match_result.get("model_used", "")
    }


@app.route("/api/matches", methods=["GET"])
def list_all_matches():
    """Suggested matches for every unclaimed lost item.

    Powers the "View all matches" page: a single sweep over all unclaimed
    lost/found pairs, prefiltered with looks_related() and capped at
    MAX_MATCH_PAIRS candidate pairs. Candidates are ranked with the keyword
    heuristic, then the best MATCHES_AI_LIMIT pairs are scored by the AI model
    when one is configured.
    """
    lost_items = [
        item for item in get_lost_items()
        if item.get("status", "unclaimed").lower() == "unclaimed"
    ]
    found_items = [
        item for item in get_found_items()
        if item.get("status", "unclaimed").lower() == "unclaimed"
    ]

    candidates = []
    truncated = False

    for lost_item in lost_items:
        for found_item in found_items:
            if not looks_related(lost_item, found_item):
                continue

            if len(candidates) >= MAX_MATCH_PAIRS:
                truncated = True
                break

            candidates.append((found_item, lost_item))

        if truncated:
            break

    # Cheap ranking pass first, so the AI is spent on the most plausible pairs.
    ranked = []
    for found_item, lost_item in candidates:
        entry = _match_entry(
            found_item,
            lost_item,
            _safe_analysis(score_match_heuristic, found_item, lost_item)
        )
        if entry:
            ranked.append((found_item, lost_item, entry))

    use_ai = _matches_use_ai()
    ai_pairs_scored = 0

    if use_ai:
        ranked.sort(key=lambda row: row[2]["match_score"], reverse=True)
        for index, (found_item, lost_item, _entry) in enumerate(ranked):
            if index >= MATCHES_AI_LIMIT:
                break
            ai_entry = _match_entry(
                found_item,
                lost_item,
                _safe_analysis(calculate_match_score, found_item, lost_item)
            )
            ai_pairs_scored += 1
            if ai_entry:
                ranked[index] = (found_item, lost_item, ai_entry)

    matches = sorted(
        (row[2] for row in ranked),
        key=lambda match: match["match_score"],
        reverse=True
    )

    return jsonify({
        "matches": matches,
        "total_matches": len(matches),
        "lost_items_checked": len(lost_items),
        "found_items_checked": len(found_items),
        "pairs_scored": len(candidates),
        # Report what actually happened rather than what was requested: a
        # configured key whose calls fail also produces heuristic scores.
        "scoring": "ai" if ai_pairs_scored else "heuristic",
        "ai_requested": use_ai,
        "ai_pairs_scored": ai_pairs_scored,
        "ai": ai_status(),
        "ai_error": last_error(),
        "truncated": truncated
    })


# ==================== STATUS UPDATES ====================

@app.route("/api/items/<item_id>/status", methods=["PUT"])
def update_item_status_route(item_id):
    """Update the status of an item (unclaimed/claimed)."""
    data = request.get_json()
    if not data or "status" not in data:
        return jsonify({"error": "status field is required"}), 400
    
    success = update_item_status(item_id, data["status"])
    
    if success:
        return jsonify({"message": "Status updated successfully"})
    else:
        return jsonify({"error": "Item not found"}), 404


# ==================== STATIC FILES ====================

# Vite writes content-hashed bundles into dist/assets, so those files can be
# cached forever. index.html must never be cached: a stale copy points at
# bundles that the next deploy deleted, and the browser then requests JS/CSS
# files that no longer exist.
ASSET_EXTENSIONS = {
    ".js", ".mjs", ".css", ".map", ".json", ".png", ".jpg", ".jpeg", ".gif",
    ".svg", ".ico", ".webp", ".woff", ".woff2", ".ttf", ".eot", ".txt",
    ".webmanifest", ".mp4", ".webm",
}


def _send_spa_index():
    """Serve dist/index.html (caching is disabled in add_cache_headers)."""
    return send_from_directory(app.static_folder, "index.html")


@app.route("/")
def serve_root():
    """Serve the React app index.html for root route."""
    return _send_spa_index()


@app.route("/<path:filename>")
def serve_static(filename):
    """Serve a real static file, falling back to index.html only for page routes."""
    safe_name = os.path.normpath(filename).lstrip("\\/")
    dist_root = os.path.abspath(app.static_folder)
    full_path = os.path.abspath(os.path.join(dist_root, safe_name))

    # Never let a crafted path escape the dist folder.
    if not full_path.startswith(dist_root + os.sep):
        return jsonify({"error": "Not found"}), 404

    if os.path.isfile(full_path):
        return send_from_directory(app.static_folder, safe_name)

    # A missing file that looks like an asset is a genuine 404. Returning
    # index.html here hands HTML to <script>/<link> tags, the browser rejects
    # the MIME type and the whole app fails to boot.
    if os.path.splitext(safe_name)[1].lower() in ASSET_EXTENSIONS:
        return jsonify({"error": "Not found"}), 404

    # Extension-less paths are client-side routes (/found, /results/<id>...).
    return _send_spa_index()


# Catch-all for API routes (must come after static file routes)
@app.route("/api/<path:path>")
def api_catchall(path):
    """Return 404 for undefined API endpoints."""
    return jsonify({"error": "Not found"}), 404


@app.errorhandler(404)
def not_found(error):
    """Serve index.html for SPA routes and real 404s for everything else."""
    if request.path.startswith("/api/"):
        return jsonify({"error": "Not found"}), 404
    if os.path.splitext(request.path)[1].lower() in ASSET_EXTENSIONS:
        return jsonify({"error": "Not found"}), 404
    return _send_spa_index()


@app.errorhandler(HTTPException)
def handle_http_exception(error):
    """Return JSON (never HTML) for HTTP errors raised on API routes.

    Clients call response.json() on API responses; an HTML error page makes
    that throw "Unexpected token '<'" and hides the real problem.
    """
    if request.path.startswith("/api/"):
        return jsonify({"error": error.description, "status": error.code}), error.code
    return error


@app.errorhandler(Exception)
def handle_unexpected_error(error):
    """Return JSON (never HTML) for unhandled errors and log the traceback."""
    app.logger.exception(
        "Unhandled error while handling %s %s", request.method, request.path
    )
    return jsonify({"error": "Internal server error", "detail": str(error)}), 500


@app.after_request
def add_cache_headers(response):
    """Hashed assets are immutable; HTML must always be revalidated."""
    if request.path.startswith("/assets/"):
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    elif response.mimetype == "text/html":
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    
    print(f"Starting Lost and Found Matcher API on port {port}")
    print(f"Debug mode: {debug}")
    
    app.run(host="0.0.0.0", port=port, debug=debug)