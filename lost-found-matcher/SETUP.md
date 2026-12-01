# Lost and Found Matcher - Setup Guide

This is a complete Lost and Found web application with AI-powered image analysis and matching.

## Quick Start

### Prerequisites
- Node.js 18+ and npm
- Python 3.8+ and pip

### Installation Steps

1. **Install Frontend Dependencies**
   ```bash
   npm install
   ```

2. **Install Backend Dependencies**
   ```bash
   cd backend
   pip install -r requirements.txt
   cd ..
   ```

3. **Configure Environment Variables**

   Create a `.env` file in the root directory:
   ```
   VITE_API_URL=http://localhost:5000
   ```

   Create a `.env` file in the `backend` directory (optional, for AI features):
   ```
   GEMINI_API_KEY=your-gemini-api-key-here
   PORT=5000
   ```

4. **Run the Application**

   **Option A: Run Frontend and Backend Separately**

   Terminal 1 - Start Backend:
   ```bash
   cd backend
   python server.py
   ```

   Terminal 2 - Start Frontend:
   ```bash
   npm run dev
   ```

   **Option B: Use npm scripts**
   ```bash
   # Terminal 1 - Backend
   npm run start:backend
   
   # Terminal 2 - Frontend
   npm run dev
   ```

## Project Structure

```
lost-found-matcher/
├── backend/              # Python Flask backend
│   ├── server.py        # Main API server
│   ├── ai_analyzer.py   # AI analysis module
│   ├── lost_found_db.py # Database operations
│   └── requirements.txt # Python dependencies
├── src/                 # Frontend source
│   ├── routes/          # Page routes
│   │   ├── found.tsx    # Report found item
│   │   ├── lost.tsx     # Report lost item
│   │   └── results.tsx  # Match results
│   └── lib/             # Shared utilities
│       └── lost-found-api.ts
├── public/              # Static assets
├── package.json         # Frontend dependencies
└── README.md            # This file
```

## Usage

### Reporting a Found Item
1. Navigate to `/found` or click "Report Found Item"
2. Fill in the item details (name, location, category, description)
3. Optionally add an image URL
4. Submit the report

### Reporting a Lost Item
1. Navigate to `/lost` or click "Report Lost Item"
2. Fill in the item details
3. Submit the report
4. View match results at `/results/$id`

### Finding Matches
- After reporting a lost item, you'll be redirected to the results page
- The system searches for potential matches against found items
- View match results with confidence scores
- Click "Claim This Item" to mark an item as claimed

## API Endpoints

- `GET /api/health` - Health check
- `GET /api/categories` - Available categories
- `GET /api/found-items` - List found items (with filters)
- `POST /api/found-items` - Report found item
- `GET /api/lost-items` - List lost items (with filters)
- `POST /api/lost-items` - Report lost item
- `POST /api/match/all` - Find all matches
- `PUT /api/items/:id/status` - Update item status

## AI Features

- Uses Google Gemini API for image analysis and matching
- Falls back to mock analysis if no API key is provided
- Extracts item characteristics, colors, brands, and distinctive features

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
- `GEMINI_API_KEY` - Google Gemini API key (optional)
- `PORT` - Server port (default: 5000)
- `FLASK_DEBUG` - Enable debug mode (default: false)

## License

MIT