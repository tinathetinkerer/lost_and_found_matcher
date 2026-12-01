"""
Lost and Found Matcher - Python Backend
Database and storage management for found and lost items.
"""

import json
import os
import uuid
from datetime import datetime
from typing import Optional

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data')
DB_FILE = os.path.join(DATA_DIR, 'lost_found_items.json')

# Ensure data directory exists
os.makedirs(DATA_DIR, exist_ok=True)


def read_db() -> dict:
    """Read the JSON database."""
    try:
        if os.path.exists(DB_FILE):
            with open(DB_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        return {"found_items": [], "lost_items": [], "matches": []}
    except (json.JSONDecodeError, IOError):
        return {"found_items": [], "lost_items": [], "matches": []}


def write_db(data: dict) -> None:
    """Write data to the JSON database."""
    with open(DB_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def generate_id(prefix: str) -> str:
    """Generate a unique ID for an item."""
    return f"{prefix}_{uuid.uuid4().hex[:12]}"


def save_found_item(
    name: str,
    location: str,
    description: str,
    category: str,
    image_url: Optional[str] = None,
    found_date: Optional[str] = None,
    status: str = "unclaimed"
) -> dict:
    """Save a found item to the database."""
    db = read_db()
    
    item = {
        "id": generate_id("found"),
        "name": name,
        "location": location,
        "description": description,
        "category": category,
        "image_url": image_url,
        "found_date": found_date or datetime.utcnow().isoformat(),
        "status": status,
        "created_at": datetime.utcnow().isoformat(),
        "ai_analysis": {}
    }
    
    db["found_items"].insert(0, item)
    write_db(db)
    return item


def save_lost_item(
    name: str,
    location: str,
    description: str,
    category: str,
    image_url: Optional[str] = None,
    lost_date: Optional[str] = None,
    status: str = "unclaimed"
) -> dict:
    """Save a lost item to the database."""
    db = read_db()
    
    item = {
        "id": generate_id("lost"),
        "name": name,
        "location": location,
        "description": description,
        "category": category,
        "image_url": image_url,
        "lost_date": lost_date or datetime.utcnow().isoformat(),
        "status": status,
        "created_at": datetime.utcnow().isoformat(),
        "ai_analysis": {}
    }
    
    db["lost_items"].insert(0, item)
    write_db(db)
    return item


def get_found_items() -> list:
    """Get all found items."""
    db = read_db()
    return db.get("found_items", [])


def get_lost_items() -> list:
    """Get all lost items."""
    db = read_db()
    return db.get("lost_items", [])


def get_item_by_id(item_id: str) -> Optional[dict]:
    """Get an item by its ID."""
    db = read_db()
    
    for item in db.get("found_items", []):
        if item["id"] == item_id:
            return item
    
    for item in db.get("lost_items", []):
        if item["id"] == item_id:
            return item
    
    return None


def update_item_status(item_id: str, status: str) -> bool:
    """Update the status of an item (unclaimed/claimed)."""
    db = read_db()
    
    for item in db.get("found_items", []):
        if item["id"] == item_id:
            item["status"] = status
            write_db(db)
            return True
    
    for item in db.get("lost_items", []):
        if item["id"] == item_id:
            item["status"] = status
            write_db(db)
            return True
    
    return False


def filter_found_items(
    location: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None
) -> list:
    """Filter found items by criteria."""
    items = get_found_items()
    
    if location:
        items = [i for i in items if i.get("location", "").lower() == location.lower()]
    
    if category:
        items = [i for i in items if i.get("category", "").lower() == category.lower()]
    
    if status:
        items = [i for i in items if i.get("status", "").lower() == status.lower()]
    
    return items


def filter_lost_items(
    location: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None
) -> list:
    """Filter lost items by criteria."""
    items = get_lost_items()
    
    if location:
        items = [i for i in items if i.get("location", "").lower() == location.lower()]
    
    if category:
        items = [i for i in items if i.get("category", "").lower() == category.lower()]
    
    if status:
        items = [i for i in items if i.get("status", "").lower() == status.lower()]
    
    return items


def add_match(found_id: str, lost_id: str, match_score: float, match_reason: str) -> dict:
    """Record a match between a found and lost item."""
    db = read_db()
    
    match = {
        "id": generate_id("match"),
        "found_id": found_id,
        "lost_id": lost_id,
        "match_score": match_score,
        "match_reason": match_reason,
        "created_at": datetime.utcnow().isoformat()
    }
    
    db["matches"].insert(0, match)
    write_db(db)
    return match