const db = require('../database');

const migrate = () => {
  console.log('Starting migration 003...');

  // 1. Revert any partial migration state
  const oldTable = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='templates_old'").get();
  if (oldTable) {
    console.log('⚠️  Found templates_old, reverting partial migration...');
    db.pragma('foreign_keys = ON');
    db.prepare('DROP TABLE IF EXISTS templates').run();
    db.prepare('ALTER TABLE templates_old RENAME TO templates').run();
    console.log('✅ Reverted partial migration successfully');
  }

  // 2. Perform the actual migration
  const cols = db.prepare('PRAGMA table_info(templates)').all();
  const filenameCol = cols.find(c => c.name === 'filename');

  if (!filenameCol) {
    console.log('✅ No filename column in templates — nothing to fix');
    return;
  }

  if (filenameCol.notnull === 0) {
    console.log('✅ filename column already nullable — nothing to fix');
    return;
  }

  console.log('⚠️  filename column is NOT NULL — fixing...');

  // Disable foreign keys so renaming table doesn't update references in child tables
  db.pragma('foreign_keys = OFF');

  // SQLite workaround: recreate table without the NOT NULL constraint
  db.prepare('ALTER TABLE templates RENAME TO templates_old').run();

  db.prepare(`
    CREATE TABLE templates (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      filename   TEXT,
      bg_color   TEXT DEFAULT '#ffffff',
      is_active  INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  // Copy all existing data
  db.prepare(`
    INSERT INTO templates (id, name, filename, bg_color, is_active, created_at)
    SELECT id, name, filename, bg_color, is_active, created_at
    FROM templates_old
  `).run();

  db.prepare('DROP TABLE templates_old').run();

  // Re-enable foreign keys
  db.pragma('foreign_keys = ON');

  console.log('✅ templates.filename is now nullable');
  console.log('✅ Migration 003 complete');
};

migrate();
