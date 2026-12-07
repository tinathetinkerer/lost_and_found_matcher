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
â”œâ”€â”€ backend/                  # Python Flask backend
â”‚   â”œâ”€â”€ server.py            # Main Flask application
â”‚   â”œâ”€â”€ ai_analyzer.py       # AI analysis module
â”‚   â”œâ”€â”€ lost_found_db.py     # Database operations
â”‚   â”œâ”€â”€ requirements.txt     # Python dependencies
â”‚   â””â”€â”€ README.md            # Backend documentation
â”œâ”€â”€ src/                      # Frontend source
â”‚   â”œâ”€â”€ routes/              # Page routes
â”‚   â”‚   â”œâ”€â”€ found.tsx        # Report found item page
â”‚   â”‚   â”œâ”€â”€ lost.tsx         # Report lost item page
â”‚   â”‚   â”œâ”€â”€ results.tsx      # Match results page
â”‚   â”‚   â””â”€â”€ __root.tsx       # Root layout
â”‚   â”œâ”€â”€ lib/                 # Shared utilities
â”‚   â”‚   â””â”€â”€ lost-found-api.ts  # API client
â”‚   â””â”€â”€ components/          # React components
â”œâ”€â”€ public/                   # Static assets
â”œâ”€â”€ package.json              # Frontend dependencies
â””â”€â”€ README.md                 # This file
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

The application uses the SAIA API (OpenAI-compatible chat completions) for:

1. **Image Analysis**: the uploaded photo is sent to the model as an
   OpenAI-style `image_url` content part, so colours, brands, logos and marks are
   read from the picture itself (the camera captures a JPEG `data:` URL).
2. **Description Analysis**: identifies keywords and distinguishing details.
3. **Matching**: calculates a 0-1 match score plus a written reason.

| Variable | Default | Purpose |
| --- | --- | --- |
| `SAIA_API_KEY` | – | Enables AI calls. Without it the keyword fallback is used. |
| `SAIA_API_URL` | `https://chat-ai.academiccloud.de/v1/chat/completions` | Chat-completions endpoint. |
| `SAIA_MODEL` | `deepseek-v4.1-flash-1017` | **Must match a model id in your SAIA catalogue.** |
| `SAIA_TIMEOUT` | `60` | Request timeout in seconds (vision calls are slow). |
| `SAIA_MAX_TOKENS` | unset | Optional `max_tokens` for the request. |
| `SAIA_TEMPERATURE` | unset | Optional; some reasoning models reject an explicit value. |

A wrong `SAIA_MODEL` (or URL) makes every call fail. When that happens the app
falls back to the keyword matcher and shows the failure reason in the UI instead
of a silent `0%`. Failed analyses are **not** cached, so correcting the model id
and reloading the page is enough to re-run them: any read or match request
re-analyses an item whose stored analysis failed (zero confidence) and writes the
fresh result back to the database only if it actually changed.

The failure reason (`ai_analysis.note`) is shown under the AI analysis card on
the results page, so an empty or low-confidence analysis can always be traced to
its cause (missing key, HTTP error, unsupported model).

### Checking whether the deployment can actually reach the AI

Two endpoints answer "why is the AI not being used?" without touching the code:

```bash
curl https://<your-service>.onrender.com/api/health              # ai block, no API call
curl "https://<your-service>.onrender.com/api/ai-status?probe=1" # + one tiny real call
```

Neither returns the key itself, only what the *running* process can see:

| Field | Meaning |
| --- | --- |
| `configured` | `true` only when a usable key is visible to the process |
| `key_env` | which variable supplied it (`SAIA_API_KEY`, `SAIA_API_TOKEN`, `SAIA_TOKEN`, `SAIA_KEY`) |
| `key_length`, `key_fingerprint` | confirms the value the host holds is the one you pasted |
| `url`, `model`, `url_is_default`, `model_is_default` | exactly what will be called |
| `last_error`, `hint` | the most recent failure and what to change |
| `probe` | result of a live one-message call (only with `?probe=1`) |

`SAIA_API_URL` accepts a full endpoint (`.../v1/chat/completions`) or just the
base URL from your provider's docs (`https://host` or `https://host/v1`); the
missing part is appended automatically. A value pasted as `SAIA_API_KEY=abc` or
`Bearer abc`, a stray newline or quote, and placeholder values such as
`your-saia-api-key-here` are all handled: the first two are cleaned up and the
placeholder counts as *not configured*.

The "All matches" page uses the same information: it says whether no key reached
the server, whether the key is there but the call failed (with the HTTP error),
or simply that the top pairs were AI-scored and the rest came from the keyword
matcher.

### Without API Key

If no API key is provided, the system uses a keyword heuristic (category, place
and wording overlap) for both analysis and matching, so the app stays usable.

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

## Deployment

### Deploying to Render

The app deploys as **one** Render Web Service: the build step compiles the React
frontend into `dist/`, and the Flask server (`backend/server.py`) serves both
`dist/` and the `/api/*` endpoints on the same origin. Because the frontend then
calls its own origin, **do not set `VITE_API_URL` in production**.

1. **Push your code to GitHub**

2. **Create the service** (Render reads `render.yaml`, or configure it manually):
   - Environment: **Python**
   - Build Command: `npm install && npm run build && pip install -r backend/requirements.txt`
   - Start Command: `cd backend && python server.py`
   - Health Check Path: `/api/health`
   - Environment variables:
     - `PORT`: `5000`
     - `SAIA_API_KEY`: the key from your SAIA account
     - `SAIA_API_URL` / `SAIA_MODEL`: the exact values from your provider's docs

   > The key only counts if it is on the **web service that runs the API**
   > (`lost-and-found-matcher`), with the exact name `SAIA_API_KEY`. Render
   > restarts the service when you save an environment variable. Afterwards
   > `https://<your-service>.onrender.com/api/health` must show
   > `"ai": {"configured": true, ...}`; `false` means the value sits on a
   > different service, uses a different name, or is still the placeholder.

3. **Verify the deployment**:
   - Health check: `https://<your-service>.onrender.com/api/health` returns `{"status":"ok",...}`
   - AI wiring: `https://<your-service>.onrender.com/api/ai-status?probe=1` returns
     `"configured": true` and `"probe": {"ok": true, ...}`
   - Report a found item and confirm the browser receives JSON, not an HTML page.

### Fixing `Unexpected token '<', "<!doctype" ... is not valid JSON`

That message means an API call received an HTML page instead of JSON. Two causes:

- `VITE_API_URL` points at a host that does not exist (a stale value baked into
  the bundle at build time). Keep it unset in production so the app calls its own
  origin.
- The backend returned a 500 error page. `backend/server.py` now answers API
  errors with JSON and logs the traceback, so check the Render logs.

## Environment Variables

### Frontend (.env)
- `VITE_API_URL` - Backend API URL (default: same origin, or http://localhost:5000)
- Local development only: set `VITE_API_URL=http://localhost:5000`

### Backend (backend/.env or the host's environment)

On Render, environment variables from the dashboard are the source of truth.
`backend/.env` is only read for local runs, and never overrides a variable that
is already set.

- `SAIA_API_KEY` - API key (also accepted as `SAIA_API_TOKEN`, `SAIA_TOKEN`, `SAIA_KEY`)
- `SAIA_API_URL` - Endpoint or base URL, e.g. `https://host/v1` (default: https://chat-ai.academiccloud.de/v1/chat/completions)
- `SAIA_MODEL` - Model id, must exist in your SAIA catalogue (default: deepseek-v4.1-flash-1017)
- `SAIA_TIMEOUT` - Request timeout in seconds (default: 60)
- `SAIA_MAX_TOKENS` - Optional `max_tokens` for AI requests (default: unset)
- `SAIA_TEMPERATURE` - Optional temperature for AI requests (default: unset)
- `PORT` - Server port (default: 5000)
- `FLASK_DEBUG` - Enable debug mode (default: false)

## Troubleshooting

### Backend not connecting
- Ensure the backend server is running on the configured port
- Check that `VITE_API_URL` is set correctly in `.env`

### AI analysis not working
- Open `https://<your-service>.onrender.com/api/health` first: the `ai` block says
  whether the running process sees a key (`configured`), which variable supplied
  it (`key_env`) and how long it is (`key_length`)
- Then open `/api/ai-status?probe=1` for a live one-message call: a wrong URL, a
  rejected key (401) or an unknown model id (400/404) is reported there with a
  hint, and the same text is stored in `last_error`
- Check `SAIA_MODEL` against your SAIA catalogue: an unknown model id makes every
  call fail, and the app then falls back to the keyword matcher
- The AI analysis card on the results page shows the exact failure reason
  (HTTP status, timeout, unsupported image input) when a call fails

### No matches found
- Check that items have been reported to the database
- Verify that location and category filters are not too restrictive

## License

MIT 
