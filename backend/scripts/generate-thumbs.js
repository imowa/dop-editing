const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const db = require('../db/database');
const { DATA_PATH } = require('../config');

const photosDir = path.join(DATA_PATH, 'photos');
const thumbsDir = path.join(DATA_PATH, 'photos', 'thumbs');
const originalsDir = path.join(DATA_PATH, 'photos', 'originals');

fs.mkdirSync(thumbsDir, { recursive: true });
fs.mkdirSync(originalsDir, { recursive: true });

const run = async () => {
    const photos = db.prepare('SELECT * FROM photos').all();
    console.log(`Processing ${photos.length} photos...`);

    for (const photo of photos) {
        const srcPath = path.join(photosDir, photo.filename);

        // Skip if source file doesn't exist
        if (!fs.existsSync(srcPath)) {
            console.warn(`  SKIP — file not found: ${photo.filename}`);
            continue;
        }

        const baseName = path.parse(photo.filename).name;
        const thumbFilename = `${baseName}_thumb.webp`;
        const displayFilename = `${baseName}.webp`;
        const originalFilename = photo.filename; // keep original name

        const thumbPath = path.join(thumbsDir, thumbFilename);
        const displayPath = path.join(photosDir, displayFilename);
        const originalPath = path.join(originalsDir, originalFilename);

        try {
            // Copy original to originals/ if not already there
            if (!fs.existsSync(originalPath)) {
                fs.copyFileSync(srcPath, originalPath);
                console.log(`  Backed up original: ${originalFilename}`);
            }

            // Generate thumbnail if missing
            if (!fs.existsSync(thumbPath)) {
                await sharp(srcPath)
                    .rotate()
                    .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
                    .webp({ quality: 75 })
                    .toFile(thumbPath);
                console.log(`  Thumbnail: ${thumbFilename}`);
            }

            // Generate display WebP if missing
            if (!fs.existsSync(displayPath)) {
                await sharp(srcPath)
                    .rotate()
                    .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
                    .webp({ quality: 85 })
                    .toFile(displayPath);
                console.log(`  Display:   ${displayFilename}`);
            }

            // Update DB record with new filenames
            db.prepare(`
        UPDATE photos
        SET thumb_filename    = ?,
            original_filename = ?
        WHERE id = ?
      `).run(thumbFilename, originalFilename, photo.id);

            // Delete original from root photo directory after it safely copied over to originals to mimic the new flow.
            if (fs.existsSync(srcPath)) {
                fs.unlinkSync(srcPath);
            }

            console.log(`  ✓ Done: ${photo.filename}`);

        } catch (err) {
            console.error(`  ✗ Error processing ${photo.filename}:`, err.message);
        }
    }

    console.log('\nAll done! Thumbnails generated.');
    process.exit(0);
};

run().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});
