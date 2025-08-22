PRAGMA journal_mode = WAL;

CREATE TABLE
    IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY,
        question TEXT NOT NULL,
        answer TEXT NOT NULL,
        is_saved INTEGER NOT NULL DEFAULT 0,
        pinned INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime ('now'))
    );

CREATE VIRTUAL TABLE IF NOT EXISTS conversations_fts USING fts5 (
    question,
    answer,
    content = 'conversations',
    content_rowid = 'id'
);

CREATE TRIGGER IF NOT EXISTS conversations_ai AFTER INSERT ON conversations BEGIN
INSERT INTO
    conversations_fts (rowid, question, answer)
VALUES
    (new.id, new.question, new.answer);

END;

CREATE TRIGGER IF NOT EXISTS conversations_au AFTER
UPDATE ON conversations BEGIN
INSERT INTO
    conversations_fts (conversations_fts, rowid, question, answer)
VALUES
    ('delete', old.id, old.question, old.answer);

INSERT INTO
    conversations_fts (rowid, question, answer)
VALUES
    (new.id, new.question, new.answer);

END;

CREATE TABLE
    IF NOT EXISTS tags (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);

CREATE TABLE
    IF NOT EXISTS conversation_tags (
        conversation_id INTEGER NOT NULL,
        tag_id INTEGER NOT NULL,
        PRIMARY KEY (conversation_id, tag_id),
        FOREIGN KEY (conversation_id) REFERENCES conversations (id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags (id) ON DELETE CASCADE
    );