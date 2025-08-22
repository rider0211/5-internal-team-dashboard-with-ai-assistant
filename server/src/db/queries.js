import { db } from './index.js';


export const insertConversation = db.prepare(
    'INSERT INTO conversations (question, answer, is_saved) VALUES (?, ?, 0)'
);
export const selectRecent = db.prepare(
    'SELECT * FROM conversations ORDER BY datetime(created_at) DESC LIMIT ?'
);
export const updateSaved = db.prepare('UPDATE conversations SET is_saved=1 WHERE id=?');
export const updatePinned = db.prepare('UPDATE conversations SET pinned=? WHERE id=?');
export const getById = db.prepare('SELECT * FROM conversations WHERE id=?');


export function hydrateTags(row) {
    return { ...row, tags: row.tags ? row.tags.split(',').filter(Boolean) : [] };
}


export const selectSavedBase = (
    `SELECT c.*, IFNULL(GROUP_CONCAT(t.name, ','), '') as tags
FROM conversations c
LEFT JOIN conversation_tags ct ON ct.conversation_id = c.id
LEFT JOIN tags t ON t.id = ct.tag_id
WHERE c.is_saved=1`
);


export const tagQueries = {
    insertTag: db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)'),
    getTag: db.prepare('SELECT id FROM tags WHERE name=?'),
    link: db.prepare('INSERT OR IGNORE INTO conversation_tags (conversation_id, tag_id) VALUES (?, ?)'),
    tagsForConversation: db.prepare(
        `SELECT t.name FROM tags t JOIN conversation_tags ct ON ct.tag_id=t.id WHERE ct.conversation_id=?`
    ),
};