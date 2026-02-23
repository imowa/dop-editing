const db = require('../database');

const cols = db.prepare('PRAGMA table_info(photos)').all().map(c => c.name);

if (!cols.includes('thumb_filename')) {
    db.prepare('ALTER TABLE photos ADD COLUMN thumb_filename TEXT').run();
    console.log('Added thumb_filename');
}
if (!cols.includes('original_filename')) {
    db.prepare('ALTER TABLE photos ADD COLUMN original_filename TEXT').run();
    console.log('Added original_filename');
}

// Backfill existing records so old photos still work
db.prepare(`
  UPDATE photos
  SET thumb_filename    = filename,
      original_filename = filename
  WHERE thumb_filename IS NULL
`).run();

console.log('Migration 004 complete');
