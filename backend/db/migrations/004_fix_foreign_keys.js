const db = require('../database');

const run = () => {
    console.log('Fixing dangling foreign keys in child tables...');

    db.pragma('foreign_keys = OFF');

    // Fix template_versions
    db.prepare('ALTER TABLE template_versions RENAME TO template_versions_old').run();
    db.prepare(`
    CREATE TABLE template_versions (
        id             INTEGER PRIMARY KEY AUTOINCREMENT,
        template_id    INTEGER NOT NULL REFERENCES templates(id),
        version_number INTEGER NOT NULL DEFAULT 1,
        filename       TEXT NOT NULL,
        is_current     INTEGER NOT NULL DEFAULT 0,
        created_at     DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `).run();
    db.prepare(`INSERT INTO template_versions SELECT * FROM template_versions_old`).run();
    db.prepare('DROP TABLE template_versions_old').run();

    // Fix template_slots
    db.prepare('ALTER TABLE template_slots RENAME TO template_slots_old').run();
    db.prepare(`
    CREATE TABLE template_slots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        template_id INTEGER NOT NULL REFERENCES templates(id),
        slot_index INTEGER NOT NULL,
        x REAL NOT NULL,
        y REAL NOT NULL,
        width REAL NOT NULL,
        height REAL NOT NULL,
        version_id INTEGER, 
        shape_type TEXT DEFAULT 'rectangle', 
        radius REAL DEFAULT 0
    )
  `).run();
    db.prepare(`INSERT INTO template_slots SELECT * FROM template_slots_old`).run();
    db.prepare('DROP TABLE template_slots_old').run();

    db.pragma('foreign_keys = ON');

    console.log('✅ Foreign keys point to templates table again.');
};

run();
