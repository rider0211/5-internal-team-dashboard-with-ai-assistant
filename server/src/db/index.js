import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { config } from '../config/env.js'; // { dbFile, ... }

export const db = new Database(config.dbFile);
db.pragma('journal_mode = WAL');

// Load schema.sql that lives alongside this file (src/db/schema.sql)
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(__dirname, 'schema.sql');
if (fs.existsSync(schemaPath)) {
    const schema = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schema);
}
