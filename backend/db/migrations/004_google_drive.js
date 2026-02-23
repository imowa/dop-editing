const Database = require('better-sqlite3');
const { DATA_PATH } = require('../../config');
const path = require('path');

const db = new Database(path.join(DATA_PATH, 'db', 'database.sqlite'));

db.exec(`
    CREATE TABLE IF NOT EXISTS google_drive_config (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        access_token TEXT,
        refresh_token TEXT,
        token_expiry INTEGER,
        drive_folder_id TEXT,
        drive_folder_name TEXT,
        connected_at TEXT,
        connected_email TEXT
    );

    INSERT OR IGNORE INTO google_drive_config (id) VALUES (1);

    CREATE TABLE IF NOT EXISTS register_drive_uploads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        register_id INTEGER NOT NULL REFERENCES registers(id),
        drive_folder_id TEXT NOT NULL,
        drive_folder_url TEXT NOT NULL,
        uploaded_at TEXT NOT NULL DEFAULT (datetime('now')),
        photo_count INTEGER NOT NULL DEFAULT 0
    );
`);

console.log('Migration 004 complete.');
db.close();
