const db = require('../database');

const migrate = () => {
    const tables = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table'"
    ).all().map(t => t.name);

    // 1. Create template_versions table
    if (!tables.includes('template_versions')) {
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
        console.log('✅ Created table: template_versions');
    }

    // 2. Migrate existing templates — move filename into version record
    const existing = db.prepare(
        'SELECT * FROM templates WHERE filename IS NOT NULL'
    ).all();

    for (const t of existing) {
        const hasVersion = db.prepare(
            'SELECT id FROM template_versions WHERE template_id = ?'
        ).get(t.id);
        if (!hasVersion) {
            db.prepare(`
        INSERT INTO template_versions (template_id, version_number, filename, is_current)
        VALUES (?, 1, ?, 1)
      `).run(t.id, t.filename);
            console.log(`✅ Migrated template "${t.name}" → version 1`);
        }
    }

    // 3. Update template_slots to reference version_id instead of template_id
    const slotCols = db.prepare('PRAGMA table_info(template_slots)').all().map(c => c.name);

    if (!slotCols.includes('version_id')) {
        db.prepare('ALTER TABLE template_slots ADD COLUMN version_id INTEGER').run();
        console.log('✅ Added: version_id to template_slots');
    }

    if (!slotCols.includes('shape_type')) {
        db.prepare("ALTER TABLE template_slots ADD COLUMN shape_type TEXT DEFAULT 'rectangle'").run();
        console.log('✅ Added: shape_type to template_slots');
    }

    if (!slotCols.includes('radius')) {
        db.prepare('ALTER TABLE template_slots ADD COLUMN radius REAL DEFAULT 0').run();
        console.log('✅ Added: radius to template_slots');
    }

    // 4. Add bg_color to templates if missing
    const tmplCols = db.prepare('PRAGMA table_info(templates)').all().map(c => c.name);
    if (!tmplCols.includes('bg_color')) {
        db.prepare("ALTER TABLE templates ADD COLUMN bg_color TEXT DEFAULT '#ffffff'").run();
        console.log('✅ Added: bg_color to templates');
    }

    // 5. Migrate existing slots — link to version_id
    const versions = db.prepare('SELECT * FROM template_versions').all();
    for (const v of versions) {
        db.prepare(`
      UPDATE template_slots
      SET version_id = ?
      WHERE template_id = ? AND version_id IS NULL
    `).run(v.id, v.template_id);
    }

    console.log('\n✅ Migration 002 complete');
};

migrate();
