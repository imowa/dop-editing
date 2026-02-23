const { DATA_PATH } = require('./backend/config');
const path = require('path');
const Database = require('better-sqlite3');
const db = new Database(path.join(DATA_PATH, 'db', 'database.sqlite'));
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
console.log('Tables:', tables.map(t => t.name));
try {
    const row = db.prepare('SELECT * FROM google_drive_config WHERE id = 1').get();
    console.log('google_drive_config row:', row);
} catch (e) {
    console.error('google_drive_config missing or broken:', e.message);
}
db.close();
