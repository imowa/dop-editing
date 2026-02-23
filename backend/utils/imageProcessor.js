const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const { DATA_PATH } = require('../config');

/**
 * Process uploaded photo — Google Drive style:
 * - Keep original untouched in /photos/original/
 * - Generate display version in /photos/ (1920px WebP)
 * - Generate thumbnail in /photos/thumbs/ (400px WebP)
 */
const processPhoto = async (uploadedPath, uploadedFilename, registerNumber) => {
    const baseName = path.parse(uploadedFilename).name;
    const ext = path.extname(uploadedFilename);
    const photosDir = path.join(DATA_PATH, 'photos', registerNumber);
    const originalsDir = path.join(DATA_PATH, 'photos', registerNumber, 'originals');
    const thumbsDir = path.join(DATA_PATH, 'photos', registerNumber, 'thumbs');

    fs.mkdirSync(photosDir, { recursive: true });
    fs.mkdirSync(originalsDir, { recursive: true });
    fs.mkdirSync(thumbsDir, { recursive: true });

    // File names
    const originalFilename = `${baseName}${ext}`;          // e.g. 177123.jpg
    const displayFilename = `${baseName}.webp`;            // e.g. 177123.webp
    const thumbFilename = `${baseName}_thumb.webp`;      // e.g. 177123_thumb.webp

    const originalPath = path.join(originalsDir, originalFilename);
    const displayPath = path.join(photosDir, displayFilename);
    const thumbPath = path.join(thumbsDir, thumbFilename);

    // 1. Move original to originals/ (untouched)
    fs.copyFileSync(uploadedPath, originalPath);

    // 2. Generate display version (1920px, WebP, quality 85)
    await sharp(uploadedPath)
        .rotate()                        // fix EXIF rotation (DSLR sideways photos)
        .resize(1920, 1920, {
            fit: 'inside',
            withoutEnlargement: true,      // never upscale
        })
        .webp({ quality: 85 })
        .toFile(displayPath);

    // 3. Generate thumbnail (400px, WebP, quality 75)
    await sharp(uploadedPath)
        .rotate()
        .resize(400, 400, {
            fit: 'inside',
            withoutEnlargement: true,
        })
        .webp({ quality: 75 })
        .toFile(thumbPath);

    // 4. Delete the temp uploaded file
    if (fs.existsSync(uploadedPath)) fs.unlinkSync(uploadedPath);

    return {
        originalFilename: `${registerNumber}/originals/${originalFilename}`,
        displayFilename: `${registerNumber}/${displayFilename}`,
        thumbFilename: `${registerNumber}/thumbs/${thumbFilename}`,
    };
};

/**
 * Process template PNG:
 * Keep original, generate compressed display version.
 * Must stay PNG (transparency needed for overlay).
 */
const processTemplate = async (uploadedPath, uploadedFilename) => {
    const baseName = path.parse(uploadedFilename).name;
    const templatesDir = path.join(DATA_PATH, 'templates');
    const originalsDir = path.join(DATA_PATH, 'templates', 'originals');

    fs.mkdirSync(originalsDir, { recursive: true });

    const originalFilename = `${baseName}.png`;
    const displayFilename = `${baseName}_display.png`;

    // Save original
    fs.copyFileSync(uploadedPath, path.join(originalsDir, originalFilename));

    // Generate compressed display PNG (max 2000px, keep transparency)
    await sharp(uploadedPath)
        .resize(2000, 2000, { fit: 'inside', withoutEnlargement: true })
        .png({ compressionLevel: 8 })
        .toFile(path.join(templatesDir, displayFilename));

    if (fs.existsSync(uploadedPath)) fs.unlinkSync(uploadedPath);

    return {
        originalFilename,
        displayFilename,  // use this for canvas overlay
    };
};

/**
 * Delete all versions of a photo
 */
const deletePhoto = (filename, thumbFilename, originalFilename) => {
    const files = [
        path.join(DATA_PATH, 'photos', filename),
        path.join(DATA_PATH, 'photos', thumbFilename),
        path.join(DATA_PATH, 'photos', originalFilename),
    ];

    files.forEach(f => {
        try {
            if (fs.existsSync(f)) fs.unlinkSync(f);
        } catch (e) {
            console.warn('Could not delete file:', f, e.message);
        }
    });
};

/**
 * Delete all versions of a template
 */
const deleteTemplate = (filename, originalFilename) => {
    const templatesDir = path.join(DATA_PATH, 'templates');
    const originalsDir = path.join(DATA_PATH, 'templates', 'originals');

    const files = [
        path.join(templatesDir, filename),
        path.join(originalsDir, originalFilename)
    ];

    files.forEach(f => {
        try {
            if (fs.existsSync(f)) fs.unlinkSync(f);
        } catch (e) {
            console.warn('Could not delete template file:', f, e.message);
        }
    });
};

module.exports = { processPhoto, processTemplate, deletePhoto, deleteTemplate };
