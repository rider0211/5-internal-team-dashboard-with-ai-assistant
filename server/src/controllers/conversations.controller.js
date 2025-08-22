import { moderate } from '../services/moderation.service.js';
import { askOpenAI } from '../services/openai.service.js';
import { insertConversation, selectRecent, updateSaved, updatePinned, getById, selectSavedBase, hydrateTags, tagQueries } from '../db/queries.js';
import { upsertTagsAndLink } from '../services/tags.service.js';
import { db } from '../db/index.js';

export async function ask(req, res) {
    try {
        const { message } = req.body || {};
        if (!message || typeof message !== 'string') return res.status(400).json({ error: 'Missing message' });
        const mod = await moderate(message);
        if (mod.flagged) return res.status(400).json({ error: 'Prompt flagged by moderation', moderation: mod });
        const answer = await askOpenAI(message);
        const info = insertConversation.run(message, answer);
        const row = getById.get(info.lastInsertRowid);
        res.json(hydrateTags(row));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to ask assistant' });
    }
}

export function recent(req, res) {
    const limit = Math.min(parseInt(req.query.limit || '50', 10), 200);
    const rows = selectRecent.all(limit).map(hydrateTags);
    res.json(rows);
}

export function save(req, res) {
    try {
        const { id, tags = [] } = req.body || {};
        if (!id) return res.status(400).json({ error: 'id is required' });
        updateSaved.run(id);
        if (Array.isArray(tags) && tags.length) upsertTagsAndLink(id, tags);
        const row = getById.get(id);
        const tagRows = tagQueries.tagsForConversation.all(id);
        res.json({ ...row, tags: tagRows.map((r) => r.name) });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to save' });
    }
}

export function updateTags(req, res) {
    try {
        const { id, tags = [] } = req.body || {};
        if (!id) return res.status(400).json({ error: 'id is required' });
        if (!Array.isArray(tags)) return res.status(400).json({ error: 'tags must be array' });
        upsertTagsAndLink(id, tags);
        const tagRows = tagQueries.tagsForConversation.all(id);
        res.json({ id, tags: tagRows.map((r) => r.name) });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update tags' });
    }
}

export function pin(req, res) {
    try {
        const { id, pinned } = req.body || {};
        if (typeof id !== 'number') return res.status(400).json({ error: 'id is required' });
        updatePinned.run(pinned ? 1 : 0, id);
        const row = getById.get(id);
        res.json(hydrateTags(row));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to pin' });
    }
}

export function saved(req, res) {
    try {
        const { query = '', tag = '' } = req.query;
        let sql = selectSavedBase;
        const params = [];
        if (query) {
            const ftsPhrase = `"${String(query).replace(/"/g, '""')}"`;
            sql += ' AND c.id IN (SELECT rowid FROM conversations_fts WHERE conversations_fts MATCH ?)';
            params.push(ftsPhrase);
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
}

export function tagsCloud(_req, res) {
    try {
        const rows = db.prepare(
            `SELECT t.name, COUNT(ct.conversation_id) as count
       FROM tags t
       LEFT JOIN conversation_tags ct ON ct.tag_id = t.id
       GROUP BY t.id
       ORDER BY count DESC, t.name ASC`
        ).all();
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to load tags cloud' });
    }
}