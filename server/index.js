import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';

const PORT = process.env.PORT || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const DB_FILE = process.env.DATABASE_FILE || 'assistant.db';
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const app = express();

app.use(cors({ origin: CLIENT_ORIGIN, credentials: false }));
app.use(express.json({ limit: '1mb' }));

// --- SQLite setup
const db = new Database(DB_FILE);
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS conversations (
  id INTEGER PRIMARY KEY,
  question TEXT NOT NULL,
  answer   TEXT NOT NULL,
  is_saved INTEGER NOT NULL DEFAULT 0,
  pinned   INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE VIRTUAL TABLE IF NOT EXISTS conversations_fts USING fts5(
  question, answer, content='conversations', content_rowid='id'
);

CREATE TRIGGER IF NOT EXISTS conversations_ai AFTER INSERT ON conversations BEGIN
  INSERT INTO conversations_fts(rowid, question, answer)
  VALUES (new.id, new.question, new.answer);
END;

CREATE TRIGGER IF NOT EXISTS conversations_au AFTER UPDATE ON conversations BEGIN
  INSERT INTO conversations_fts(conversations_fts, rowid, question, answer)
  VALUES('delete', old.id, old.question, old.answer);
  INSERT INTO conversations_fts(rowid, question, answer)
  VALUES (new.id, new.question, new.answer);
END;

CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS conversation_tags (
  conversation_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  PRIMARY KEY (conversation_id, tag_id),
  FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  FOREIGN KEY(tag_id) REFERENCES tags(id) ON DELETE CASCADE
);
`);

// --- Helpers
const insertConversation = db.prepare(
    'INSERT INTO conversations (question, answer, is_saved) VALUES (?, ?, 0)'
);
const selectRecent = db.prepare(
    'SELECT * FROM conversations ORDER BY datetime(created_at) DESC LIMIT ?'
);
const updateSaved = db.prepare(
    'UPDATE conversations SET is_saved=1 WHERE id=?'
);
const updatePinned = db.prepare(
    'UPDATE conversations SET pinned=? WHERE id=?'
);
const selectSavedBase = (
    `SELECT c.*, IFNULL(GROUP_CONCAT(t.name, ','), '') as tags
   FROM conversations c
   LEFT JOIN conversation_tags ct ON ct.conversation_id = c.id
   LEFT JOIN tags t ON t.id = ct.tag_id
   WHERE c.is_saved=1`
);

function hydrateTags(row) {
    return { ...row, tags: row.tags ? row.tags.split(',').filter(Boolean) : [] };
}

function upsertTagsAndLink(conversationId, tagNames = []) {
    const insTag = db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)');
    const getTag = db.prepare('SELECT id FROM tags WHERE name=?');
    const link = db.prepare(
        'INSERT OR IGNORE INTO conversation_tags (conversation_id, tag_id) VALUES (?, ?)'
    );
    const trx = db.transaction((names) => {
        for (const name of names) {
            if (!name) continue;
            insTag.run(name);
            const { id } = getTag.get(name);
            link.run(conversationId, id);
        }
    });
    trx(tagNames);
}

// --- OpenAI helpers
async function moderate(text) {
    const res = await fetch('https://api.openai.com/v1/moderations', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({ model: 'omni-moderation-latest', input: text }),
    });
    if (!res.ok) throw new Error(`Moderation failed: ${res.status}`);
    const data = await res.json();
    const flagged = data.results?.[0]?.flagged || false;
    const categories = data.results?.[0]?.categories || {};
    return { flagged, categories };
}

async function askOpenAI(userMessage) {
    const sys = 'You are a helpful internal assistant. Answer clearly and concisely. If code helps, include it.';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
            model: OPENAI_MODEL,
            messages: [
                { role: 'system', content: sys },
                { role: 'user', content: userMessage }
            ],
            temperature: 0.3,
            max_tokens: 600
        }),
    });
    if (!res.ok) {
        const body = await res.text();
        throw new Error(`OpenAI error ${res.status}: ${body}`);
    }
    const data = await res.json();
    const answer = data.choices?.[0]?.message?.content?.trim() || '';
    return answer;
}

// --- Routes
app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
});

app.get('/api/recent', (req, res) => {
    const limit = Math.min(parseInt(req.query.limit || '50', 10), 200);
    const rows = selectRecent.all(limit).map(hydrateTags);
    res.json(rows);
});

app.post('/api/ask', async (req, res) => {
    try {
        const { message } = req.body || {};
        if (!message || typeof message !== 'string') {
            return res.status(400).json({ error: 'Missing message' });
        }

        // moderation
        const mod = await moderate(message);
        if (mod.flagged) {
            return res.status(400).json({ error: 'Prompt flagged by moderation', moderation: mod });
        }

        // ask OpenAI
        const answer = await askOpenAI(message);

        // persist
        const info = insertConversation.run(message, answer);
        const row = db.prepare('SELECT * FROM conversations WHERE id=?').get(info.lastInsertRowid);

        res.json(hydrateTags(row));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to ask assistant' });
    }
});

app.post('/api/save', (req, res) => {
    try {
        const { id, tags = [] } = req.body || {};
        if (!id) return res.status(400).json({ error: 'id is required' });
        updateSaved.run(id);
        if (Array.isArray(tags) && tags.length) upsertTagsAndLink(id, tags);
        const row = db.prepare('SELECT * FROM conversations WHERE id=?').get(id);
        // hydrate tags
        const tagRows = db.prepare(
            `SELECT t.name FROM tags t
       JOIN conversation_tags ct ON ct.tag_id=t.id
       WHERE ct.conversation_id=?`
        ).all(id);
        res.json({ ...row, tags: tagRows.map((r) => r.name) });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to save' });
    }
});

app.post('/api/tags', (req, res) => {
    try {
        const { id, tags = [] } = req.body || {};
        if (!id) return res.status(400).json({ error: 'id is required' });
        if (!Array.isArray(tags)) return res.status(400).json({ error: 'tags must be array' });
        upsertTagsAndLink(id, tags);
        const tagRows = db.prepare(
            `SELECT t.name FROM tags t
       JOIN conversation_tags ct ON ct.tag_id=t.id
       WHERE ct.conversation_id=?`
        ).all(id);
        res.json({ id, tags: tagRows.map((r) => r.name) });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update tags' });
    }
});

app.post('/api/pin', (req, res) => {
    try {
        const { id, pinned } = req.body || {};
        if (typeof id !== 'number') return res.status(400).json({ error: 'id is required' });
        updatePinned.run(pinned ? 1 : 0, id);
        const row = db.prepare('SELECT * FROM conversations WHERE id=?').get(id);
        res.json(hydrateTags(row));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to pin' });
    }
});

app.get('/api/saved', (req, res) => {
    try {
        const { query = '', tag = '' } = req.query;

        let sql = selectSavedBase;
        const params = [];

        if (query) {
            sql += ' AND c.id IN (SELECT rowid FROM conversations_fts WHERE conversations_fts MATCH ?)';
            params.push(query);
        }
        if (tag) {
            sql += ' AND c.id IN (SELECT conversation_id FROM conversation_tags WHERE tag_id=(SELECT id FROM tags WHERE name=?))';
            params.push(tag);
        }
        sql += ' GROUP BY c.id ORDER BY c.pinned DESC, datetime(c.created_at) DESC LIMIT 200';

        const rows = db.prepare(sql).all(...params).map(hydrateTags);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch saved' });
    }
});

app.get('/api/tags-cloud', (_req, res) => {
    const rows = db.prepare(
        `SELECT t.name, COUNT(ct.conversation_id) as count
     FROM tags t LEFT JOIN conversation_tags ct ON ct.tag_id=t.id
     GROUP BY t.id ORDER BY count DESC, t.name ASC`
    ).all();
    res.json(rows);
});

// --- Serve built client (optional prod)
const distPath = path.resolve(process.cwd(), '../client/dist');
if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
    });
}

app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
});