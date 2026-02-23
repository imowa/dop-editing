/**
 * One-time migration: move photos from flat folders to per-register subfolders.
 * Run with: node backend/scripts/migratePhotoFolders.js
 */

const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const config = require('../config');
const { DATA_PATH } = config;

const DB_PATH = path.join(config.dataPath, 'db', 'database.sqlite');
const db = new Database(DB_PATH);

const photos = db.prepare(`
    SELECT p.id, p.filename, p.thumb_filename, p.original_filename, r.register_number
    FROM photos p
    JOIN registers r ON r.id = p.register_id
`).all();

console.log(`Found ${photos.length} photos to migrate.\n`);

let migrated = 0;
let skipped = 0;

const update = db.prepare(`
    UPDATE photos SET filename = ?, thumb_filename = ?, original_filename = ? WHERE id = ?
`);

for (const photo of photos) {
    const reg = photo.register_number;

    // Derive bare filenames from whatever is currently stored
    const bareDisplay = path.basename(photo.filename);
    const bareThumb = path.basename(photo.thumb_filename || photo.filename);
    const bareOriginal = path.basename(photo.original_filename || photo.filename);

    // Old absolute paths (flat structure)
    const oldDisplay = path.join(DATA_PATH, 'photos', bareDisplay);
    const oldThumb = path.join(DATA_PATH, 'photos', 'thumbs', bareThumb);
    const oldOriginal = path.join(DATA_PATH, 'photos', 'originals', bareOriginal);

    // New relative paths (for DB storage)
    const newDisplayRel = `${reg}/${bareDisplay}`;
    const newThumbRel = `${reg}/thumbs/${bareThumb}`;
    const newOriginalRel = `${reg}/originals/${bareOriginal}`;

    // New absolute paths (for fs operations)
    const newDisplay = path.join(DATA_PATH, 'photos', newDisplayRel);
    const newThumb = path.join(DATA_PATH, 'photos', newThumbRel);
    const newOriginal = path.join(DATA_PATH, 'photos', newOriginalRel);

    // Create target directories
    fs.mkdirSync(path.dirname(newDisplay), { recursive: true });
    fs.mkdirSync(path.dirname(newThumb), { recursive: true });
    fs.mkdirSync(path.dirname(newOriginal), { recursive: true });

    let anyMoved = false;

    const moveFile = (oldPath, newPath, label) => {
        if (fs.existsSync(oldPath)) {
            fs.renameSync(oldPath, newPath);
            console.log(`  [${label}] ${oldPath} → ${newPath}`);
            anyMoved = true;
        } else {
            console.warn(`  [${label}] MISSING: ${oldPath}`);
        }
    };

    console.log(`Photo ID ${photo.id} (${reg}):`);
    moveFile(oldDisplay, newDisplay, 'display');
    moveFile(oldThumb, newThumb, 'thumb');
    moveFile(oldOriginal, newOriginal, 'original');

    // Update DB row to store new relative paths
    update.run(newDisplayRel, newThumbRel, newOriginalRel, photo.id);

    anyMoved ? migrated++ : skipped++;
    console.log('');
}

console.log(`Migration complete. Migrated: ${migrated}, Skipped: ${skipped}`);
db.close();
