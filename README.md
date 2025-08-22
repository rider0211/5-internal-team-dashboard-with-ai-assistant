# Internal Team Dashboard with AI Assistant (React + Express + Tailwind v4 + SQLite)

## 1) Summary

A login‑free internal dashboard where teammates can ask an AI assistant questions, see recent conversations, and save the best answers into a searchable, tagged knowledge base.

**Client:** React (Vite) + TypeScript + Tailwind v4

**Server:** Express (ES Modules) + SQLite (via `better-sqlite3`)

**AI:** OpenAI Responses API (model server‑selectable)

### Features

* **Ask Assistant** textbox → calls OpenAI, shows answer beneath the prompt
* **Recent messages** stream
* **Save to Knowledge Base** with a **Tag Modal** (no `prompt()`)
* **Tagging & Search** (SQLite **FTS5**) and **Pinned** answers
* **Tags Cloud** in sidebar, quick filter by tag
* **Toasts** for status (React‑Toastify)
* **Basic moderation** before sending to the model
* Dark gradient UI with Tailwind **v4** (zero‑config + `@tailwindcss/vite`)

### Project Structure

```
internal-ai-dashboard/
├─ server/                 # Express + SQLite (ESM)
│  ├─ package.json         # "type": "module"
│  └─ src/
│     ├─ index.js          # creates server & mounts routes
│     ├─ app.js            # express app, cors, json, routes
│     ├─ routes/
│     │  └─ conversations.routes.js   # /api/* endpoints
│     ├─ controllers/
│     │  └─ conversations.controller.js  # ask, recent, save, tags, pin, saved, tags-cloud
│     ├─ services/
│     │  ├─ openai.service.js       # askOpenAI()
│     │  ├─ moderation.service.js   # moderate()
│     │  └─ tags.service.js         # upsertTagsAndLink() (uses db.transaction)
│     ├─ db/
│     │  ├─ index.js       # exports `db` (better-sqlite3), loads schema
│     │  ├─ queries.js     # prepared statements & helpers
│     │  └─ schema.sql     # tables, FTS5, triggers
│     ├─ config/
│     │  └─ env.js         # reads env vars with defaults
│     └─ middlewares/
│        └─ cors.js        # CORS by CLIENT_ORIGIN
│
└─ client/                 # React + TS + Tailwind v4
   ├─ index.html
   ├─ vite.config.ts       # + @tailwindcss/vite
   └─ src/
      ├─ App.tsx
      ├─ main.tsx
      ├─ styles/index.css  # @import "tailwindcss"; + @theme tokens
      ├─ lib/
      │  ├─ api.ts         # JSON fetch wrapper + endpoints
      │  └─ types.ts
      ├─ components/
      │  ├─ MessageCard.tsx
      │  ├─ SavedItem.tsx
      │  ├─ TagModal.tsx
      │  └─ ui/{Button,Input,TagChip}.tsx
      └─ pages/
         └─ Dashboard.tsx  # main page: ask + recent + sidebar
```

---

## 2) Installation

### Prerequisites

* **Node** ≥ 20 (tested on 22.15.0)
* An **OpenAI API key**

### Clone & install

```bash
# from your workspace
git clone https://github.com/rider0211/5-internal-team-dashboard-with-ai-assistant.git
cd 5-internal-team-dashboard-with-ai-assistant.git
```

**Server**

```bash
cd server
cp .env.example .env   # create & edit
npm install
npm run dev            # or: node --watch src/index.js
# → http://localhost:4000
```

**Client**

```bash
cd ../client
npm install
npm run dev
# → http://localhost:5173
```

### Environment variables

**`server/.env`**

```ini
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
DATABASE_FILE=./assistant.db
```

**`client/.env`** (optional)

```ini
# Needed only if your API isn’t at http://localhost:4000
VITE_API_URL=http://localhost:4000
```

---

## 3) How to Run

### Development

**Start the server**

```bash
cd server
npm run dev
```

**Start the client**

```bash
cd client
npm run dev
```

Open the client at **[http://localhost:5173](http://localhost:5173)**, ask a question, save useful answers with tags, and try filtering by tag and search.

### API reference (quick testing)

**Health**

```bash
curl http://localhost:4000/api/health
```

**Ask**

```bash
curl -X POST http://localhost:4000/api/ask \
  -H "Content-Type: application/json" \
  -d '{"message":"How do I deploy our service?"}'
```

**Recent**

```bash
curl "http://localhost:4000/api/recent?limit=10"
```

**Save with tags**

```bash
curl -X POST http://localhost:4000/api/save \
  -H "Content-Type: application/json" \
  -d '{"id": 1, "tags": ["kb","runbook"]}'
```

**Add tags**

```bash
curl -X POST http://localhost:4000/api/tags \
  -H "Content-Type: application/json" \
  -d '{"id": 1, "tags": ["howto"]}'
```

**Pin / Unpin**

```bash
curl -X POST http://localhost:4000/api/pin \
  -H "Content-Type: application/json" \
  -d '{"id": 1, "pinned": true}'
```

**Search saved** (FTS5; quotes are escaped internally)

```bash
curl "http://localhost:4000/api/saved?query=runbook&tag=kb"
```

**Tags cloud**

```bash
curl http://localhost:4000/api/tags-cloud
```


## 4) Bonus Points in This Project

* **React‑Toastify** toasts for ask/save/tag/pin/search status
* **Tag Modal** for clean tag editing (no `prompt()`)
* **Safe FTS5 search**: wraps user query as a phrase and escapes quotes
* **DB transactions** for tag upsert/link (atomic)
* **Tailwind v4** tokens via `@theme` for consistent dark palette
* **ESM everywhere**: `"type":"module"` and explicit file extensions

---

## Troubleshooting

* **ESM vs CJS**: If you see `Cannot use import statement outside a module`, ensure `server/package.json` has `"type": "module"` and you run from `/server`.
* **`db.transaction` undefined**: Don’t call `.db` on prepared statements; import `{ db }` and use `db.transaction(...)`.
* **FTS5 syntax near '"'**: We escape quotes and wrap in a phrase; if you changed it, revert to the safe version in `saved()`.
* **404 `/api/tags-cloud`**: Ensure the route is registered and handler returns JSON.
* **CORS**: Set `CLIENT_ORIGIN` to your client URL.
* **Windows path issues**: Build schema path via `import.meta.url` or `process.cwd()` consistently.
* **SQLite locks**: Use WAL mode (set in `db/index.js`) and keep one DB handle per process.

---

## Tech Stack

* **Frontend**: React 18, Vite, TypeScript, Tailwind v4, React‑Toastify
* **Backend**: Node.js, Express (ES Modules)
* **DB**: SQLite (`better-sqlite3`) + FTS5
* **AI**: OpenAI (Responses API)

---

## Internal Tooling Mindset (Why it’s built this way)

* **Ship value fast**: small v0, iterate with real users
* **Prefer integrations** over reinvention (OpenAI API, SQLite FTS)
* **Operational sanity**: health check, transactions, safe error surfaces
* **Secure by default**: moderation, CORS, env‑driven config
* **Simple > clever**: boring tech, typed client, purpose‑based folders
