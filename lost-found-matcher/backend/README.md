# Lost and Found Matcher - Python Backend

A Flask-based API server for a Lost and Found web application with AI-powered image analysis and matching.

## Features

- **Found Item Reporting**: Users can report found items with photos and descriptions
- **Lost Item Reporting**: Users can report lost items to find matches
- **AI Image Analysis**: Uses SAIA API (OpenAI-compatible) to analyze item images and extract characteristics
- **AI Matching**: Compares lost and found items using AI to find potential matches
- **JSON Database**: Stores all items in a local JSON file

## Setup

### Prerequisites

- Python 3.8+
- pip package manager
- SAIA API key (optional, for AI features)

### Installation

1. Install Python dependencies:
```bash
pip install -r requirements.txt
```

2. Set up environment variables (optional):
```bash
export SAIA_API_KEY="your-api-key-here"
export SAIA_API_URL="https://api.saia.com/v1/chat/completions"  # Default
export SAIA_MODEL="gpt-4o-mini"  # Default model
export PORT=5000  # Default port
```

3. Run the server:
```bash
python server.py
```

The server will start on `http://localhost:5000`

## API Endpoints

### Health Check
- `GET /api/health` - Check if the server is running

### Categories
- `GET /api/categories` - Get list of available item categories

### Found Items
- `GET /api/found-items` - List all found items (with optional filters)
- `POST /api/found-items` - Create a new found item report
- `GET /api/found-items/:id` - Get a specific found item
- `POST /api/found-items/:id/analyze` - Trigger AI analysis for a found item

### Lost Items
- `GET /api/lost-items` - List all lost items (with optional filters)
- `POST /api/lost-items` - Create a new lost item report
- `GET /api/lost-items/:id` - Get a specific lost item
- `POST /api/lost-items/:id/analyze` - Trigger AI analysis for a lost item

### Matching
- `POST /api/match` - Find matches for a lost item against specific or all found items
- `POST /api/match/all` - Find all potential matches for a lost item

### Status Updates
- `PUT /api/items/:id/status` - Update item status (unclaimed/claimed)

## Data Model

### Found Item
```json
{
  "id": "found_abc123",
  "name": "Item Name",
  "location": "Where found",
  "description": "Item description",
  "category": "Category",
  "image_url": "https://example.com/image.jpg",
  "found_date": "2024-01-01T00:00:00",
  "status": "unclaimed",
  "created_at": "2024-01-01T00:00:00",
  "ai_analysis": {
    "success": true,
    "analysis": {
      "item_type": "backpack",
      "color": "blue",
      "brand": "Nike",
      "distinctive_features": ["red stripe", "large size"],
      "condition": "good",
      "material": "nylon",
      "size_estimate": "large",
      "confidence": 0.85
    },
    "model_used": "gpt-4o-mini"
  }
}
```

### Lost Item
```json
{
  "id": "lost_abc123",
  "name": "Item Name",
  "location": "Where lost",
  "description": "Item description",
  "category": "Category",
  "image_url": "https://example.com/image.jpg",
  "lost_date": "2024-01-01T00:00:00",
  "status": "unclaimed",
  "created_at": "2024-01-01T00:00:00",
  "ai_analysis": {
    "success": true,
    "analysis": {
      "extracted_keywords": ["backpack", "blue", "Nike"],
      "item_type": "backpack",
      "unique_identifiers": ["red stripe"],
      "color": "blue",
      "brand": "Nike",
      "location_hint": "library",
      "confidence": 0.9
    },
    "model_used": "gpt-4o-mini"
  }
}
```

## AI Analysis

The backend uses SAIA API (OpenAI-compatible) for:

1. **Image Analysis**: Analyzes found item images to extract characteristics like item type, color, brand, and distinctive features
2. **Description Analysis**: Extracts key information from lost item descriptions
3. **Matching**: Compares lost and found items to calculate match scores

## Database

Items are stored in `data/lost_found_items.json` with the following structure:
```json
{
  "found_items": [...],
  "lost_items": [...],
  "matches": [...]
}
```

## Notes

- AI features require a valid SAIA API key
- Without API key, the system will use fallback mock analysis
- The database is stored locally in JSON format