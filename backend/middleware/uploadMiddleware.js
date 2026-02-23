const multer = require('multer');
const db = require('../db/database');
const path = require('path');
const config = require('../config');
const fs = require('fs');

// Ensure directories exist
const templatesDir = path.join(config.dataPath, 'templates');
const photosBaseDir = path.join(config.dataPath, 'photos');

// Create base directories
[templatesDir, photosBaseDir].forEach(dir => {
    try {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    } catch (err) {
        console.error('Error creating directory:', dir, err);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
        return cb(null, true);
    } else {
        cb(new Error('Only images are allowed (jpeg, jpg, png)!'));
    }
};

// Template Upload Storage
const templateStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (!fs.existsSync(templatesDir)) {
            fs.mkdirSync(templatesDir, { recursive: true });
        }
        cb(null, templatesDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + path.extname(file.originalname);
        cb(null, uniqueSuffix);
    }
});

// Photo Upload Storage
const photoStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        const { registerId } = req.params;
        if (!registerId) {
            return cb(new Error('Register ID is required for photo uploads'));
        }

        try {
            const stmt = db.prepare('SELECT register_number FROM registers WHERE id = ?');
            const register = stmt.get(registerId);

            if (!register) {
                return cb(new Error('Register not found'));
            }

            if (!fs.existsSync(photosBaseDir)) {
                fs.mkdirSync(photosBaseDir, { recursive: true });
            }
            console.log('[MULTER] Saving to:', photosBaseDir);
            cb(null, photosBaseDir);
        } catch (err) {
            cb(err);
        }
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
        cb(null, uniqueSuffix);
    }
});

const uploadTemplate = multer({
    storage: templateStorage,
    fileFilter: fileFilter,
    limits: { fileSize: 20 * 1024 * 1024 } // 20MB limit
});

const uploadPhotos = multer({
    storage: photoStorage,
    fileFilter: fileFilter,
    limits: { fileSize: 20 * 1024 * 1024 } // 20MB limit
});

module.exports = {
    uploadTemplate,
    uploadPhotos
};
