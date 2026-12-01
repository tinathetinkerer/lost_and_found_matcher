# Lost and Found Matcher

A web application that helps reunite lost items with their owners using AI-powered image analysis and matching. Users can report found items and lost items, and the system uses AI to find potential matches based on item characteristics.

## Features

- **Report Found Items**: Users can report items they've found with photos and descriptions
- **Report Lost Items**: Users can report items they've lost to find potential matches
- **AI Image Analysis**: Uses SAIA API (OpenAI-compatible) to analyze item images and extract characteristics (color, brand, distinctive features, etc.)
- **AI Matching**: Compares lost and found items using AI to find potential matches with confidence scores
- **Location-based Filtering**: Filter items by location for more relevant matches
- **Status Tracking**: Track item status (unclaimed/claimed)

## Tech Stack

### Frontend
- **Framework**: TanStack Start (React)
- **Routing**: TanStack Router
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI + custom components
- **Form Handling**: React Hook Form + Zod validation

### Backend
- **Framework**: Flask (Python)
- **Database**: JSON file storage
- **AI**: SAIA API (OpenAI-compatible) for image analysis and matching

## Project Structure

```
.
├── backend/                  # Python Flask backend
│   ├── server.py            # Main Flask application
│   ├── ai_analyzer.py       # AI analysis module
│   ├── lost_found_db.py     # Database operations
│   ├── requirements.txt     # Python dependencies
│   └── README.md            # Backend documentation
├── src/                      # Frontend source
│   ├── routes/              # Page routes
│   │   ├── found.tsx        # Report found item page
│   │   ├── lost.tsx         # Report lost item page
│   │   ├── results.tsx      # Match results page
│   │   └── __root.tsx       # Root layout
│   ├── lib/                 # Shared utilities
│   │   └── lost-found-api.ts  # API client
│   └── components/          # React components
├── public/                   # Static assets
├── package.json              # Frontend dependencies
└── README.md                 # This file
```

## Setup and Installation

### Prerequisites

- Node.js 18+ and npm
- Python 3.8+ and pip
- SAIA API key (optional, for AI features)

### Installation

1. **Install Frontend Dependencies**
```bash
npm install
```

2. **Install Backend Dependencies**
```bash
npm run backend:install
# or manually:
cd backend
pip install -r requirements.txt
```

3. **Configure Environment Variables**

Create a `.env` file in the root directory:
```bash
VITE_API_URL=http://localhost:5000
```

Create a `.env` file in the `backend` directory (optional):
```bash
SAIA_API_KEY=your-saia-api-key-here
PORT=5000
```

4. **Run the Application**

**Option A: Run Frontend and Backend Separately**

Terminal 1 - Start Backend:
```bash
npm run start:backend
# or
cd backend
python server.py
```

Terminal 2 - Start Frontend:
```bash
npm run dev
```

**Option B: Run Frontend Only (with mock data)**
```bash
npm run dev
```
The frontend will use mock data if the backend is not running.

## Usage

### Reporting a Found Item

1. Navigate to `/found` or click "Report Found Item"
2. Fill in the item details:
   - Name/Description
   - Location where found
   - Category
   - Detailed description
   - Optional image URL
3. Submit the report
4. AI will analyze the item and extract characteristics

### Reporting a Lost Item

1. Navigate to `/lost` or click "Report Lost Item"
2. Fill in the item details:
   - Name/Description
   - Location where lost
   - Category
   - Detailed description
   - Optional image URL
3. Submit the report
4. AI will analyze the item and extract keywords

### Finding Matches

1. After reporting a lost item, you'll be redirected to the results page
2. The system will search for potential matches against found items
3. View match results with confidence scores
4. Click "Claim This Item" to mark an item as claimed

## API Endpoints

### Health Check
```
GET /api/health
```

### Categories
```
GET /api/categories
```

### Found Items
```
GET /api/found-items?location=&category=&status=
POST /api/found-items
GET /api/found-items/:id
POST /api/found-items/:id/analyze
```

### Lost Items
```
GET /api/lost-items?location=&category=&status=
POST /api/lost-items
GET /api/lost-items/:id
POST /api/lost-items/:id/analyze
```

### Matching
```
POST /api/match
POST /api/match/all
```

### Status Updates
```
PUT /api/items/:id/status
```

## AI Analysis

The application uses SAIA API (OpenAI-compatible) for:

1. **Image Analysis**: Extracts item characteristics from photos
2. **Description Analysis**: Identifies key information from text descriptions
3. **Matching**: Calculates match scores between lost and found items

### Without API Key

If no API key is provided, the system uses mock/fallback analysis with basic keyword extraction.

## Database

Items are stored in `backend/data/lost_found_items.json`:
```json
{
  "found_items": [...],
  "lost_items": [...],
  "matches": [...]
}
```

## Development

### Running Linter
```bash
npm run lint
```

### Formatting Code
```bash
npm run format
```

### Building for Production
```bash
npm run build
```

## Environment Variables

### Frontend (.env)
- `VITE_API_URL` - Backend API URL (default: http://localhost:5000)

### Backend (backend/.env)
- `SAIA_API_KEY` - SAIA API key (optional)
- `SAIA_API_URL` - SAIA API endpoint URL (default: https://api.saia.com/v1/chat/completions)
- `SAIA_MODEL` - Model to use (default: gpt-4o-mini)
- `PORT` - Server port (default: 5000)
- `FLASK_DEBUG` - Enable debug mode (default: false)

## Troubleshooting

### Backend not connecting
- Ensure the backend server is running on the configured port
- Check that `VITE_API_URL` is set correctly in `.env`

### AI analysis not working
- Verify your SAIA API key is set correctly
- Check that the API key has the necessary permissions

### No matches found
- Check that items have been reported to the database
- Verify that location and category filters are not too restrictive

## License

MIT