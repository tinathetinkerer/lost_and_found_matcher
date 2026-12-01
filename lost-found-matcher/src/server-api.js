const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.API_PORT || 4000;
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'suggestions.json');
const GEMINI_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || null;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'text-bison-001';
const USE_KEY_PARAM = process.env.GEMINI_USE_KEY_PARAM === 'true';

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({}), 'utf8');

function readDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) || {};
  } catch (e) {
    return {};
  }
}

function writeDB(obj) {
  fs.writeFileSync(DB_FILE, JSON.stringify(obj, null, 2), 'utf8');
}

async function callGemini(prompt) {
  if (!GEMINI_KEY) return null;

  // Try Google Generative Language API v1beta2 endpoint structure. If this environment uses an API key param, append ?key=
  const urlBase = `https://generativelanguage.googleapis.com/v1beta2/models/${GEMINI_MODEL}:generateText`;
  const url = USE_KEY_PARAM ? `${urlBase}?key=${GEMINI_KEY}` : urlBase;

  const body = {
    prompt: {
      text: prompt,
    },
    temperature: 0.2,
    maxOutputTokens: 400,
  };

  const headers = {
    'Content-Type': 'application/json',
  };
  if (!USE_KEY_PARAM) headers['Authorization'] = `Bearer ${GEMINI_KEY}`;

  try {
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
    if (!res.ok) {
      const txt = await res.text();
      console.error('Gemini API error', res.status, txt);
      return null;
    }
    const json = await res.json();
    // Attempt to extract text output from common response shapes
    // v1beta2: { candidates: [{ output: "..." }], }
    const out = (json?.candidates && json.candidates[0]?.output) || json?.output || json?.candidates?.[0]?.content || null;
    return out;
  } catch (e) {
    console.error('Error calling Gemini', e);
    return null;
  }
}

function buildPrompt(noteText) {
  return `You are a helpful assistant that finds concise, relevant external resources (articles, videos, tutorials) related to the user's note. Received the user's note delimited by triple backticks:\n\n```${noteText}```\n\nReturn a JSON array (no explanation) with up to 8 items. Each item should include: title, type ("article" or "video"), url (if available), snippet (1-2 sentence summary), tags (array of short keywords), and confidence (0-1 number). Example: [{"title":"...","type":"article","url":"https://...","snippet":"...","tags":["tag1","tag2"],"confidence":0.83}]. Ensure valid JSON only.`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'POST' && url.pathname === '/api/suggestions') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const text = payload.text || payload.noteText || '';
        const noteId = payload.noteId || null;
        if (!text) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Missing text' }));
          return;
        }

        const prompt = buildPrompt(text);

        const raw = await callGemini(prompt);
        let items = null;
        if (raw) {
          try {
            items = JSON.parse(raw);
          } catch (e) {
            console.warn('Gemini returned non-json, attempting to extract JSON...');
            // attempt to find first JSON block
            const m = raw.match(/(\[\{[\s\S]*\}\])/);
            if (m) {
              try {
                items = JSON.parse(m[1]);
              } catch (e2) {
                items = null;
              }
            }
          }
        }

        if (!items) {
          // Fallback: generate simple mock items (safe for local testing)
          items = [
            {
              title: 'Related article on the topic',
              type: 'article',
              url: 'https://example.com/article-about-topic',
              snippet: text.slice(0, 120) + (text.length > 120 ? '…' : ''),
              tags: ['related', 'example'],
              confidence: 0.5,
            },
          ];
        }

        // persist
        const db = readDB();
        const key = noteId || 'note:ad-hoc';
        db[key] = db[key] || [];
        const stamped = items.map((it, i) => ({ id: `${key}:${Date.now()}:${i}`, createdAt: new Date().toISOString(), ...it }));
        db[key] = stamped.concat(db[key]);
        writeDB(db);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ items: stamped }));
      } catch (e) {
        console.error(e);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'server error' }));
      }
    });
    return;
  }

  if (req.method === 'GET' && url.pathname.startsWith('/api/notes/')) {
    // GET /api/notes/:id/suggestions
    const parts = url.pathname.split('/').filter(Boolean);
    // parts: ['api','notes',':id','suggestions']
    if (parts.length >= 4 && parts[3] === 'suggestions') {
      const noteId = parts[2];
      const db = readDB();
      const list = db[noteId] || [];
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ items: list }));
      return;
    }
  }

  // fallback for simple health
  if (req.method === 'GET' && url.pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'not found' }));
});

server.listen(PORT, () => console.log(`API server listening on http://localhost:${PORT}`));
