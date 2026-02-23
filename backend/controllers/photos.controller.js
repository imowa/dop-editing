const db = require('../db/database');
const path = require('path');
const fs = require('fs');
const config = require('../config');
const { processPhoto, deletePhoto: processDeletePhoto } = require('../utils/imageProcessor');

exports.uploadPhotos = async (req, res, next) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ message: 'No files uploaded' });
        }

        const registerId = req.params.registerId || req.params.id;

        const register = db.prepare('SELECT id, register_number FROM registers WHERE id = ?').get(registerId);
        if (!register) {
            return res.status(404).json({ error: 'Register not found' });
        }

        const results = [];
        const insert = db.prepare(`
            INSERT INTO photos (register_id, filename, thumb_filename, original_filename) 
            VALUES (?, ?, ?, ?)
        `);

        for (const file of req.files) {
            const { originalFilename, displayFilename, thumbFilename } =
                await processPhoto(file.path, file.filename, register.register_number);

            const result = insert.run(registerId, displayFilename, thumbFilename, originalFilename);

            results.push({
                id: result.lastInsertRowid,
                register_id: registerId,
                filename: displayFilename,
                thumb_filename: thumbFilename,
                original_filename: originalFilename,
                thumb_url: `/uploads/photos/${thumbFilename}`,
                display_url: `/uploads/photos/${displayFilename}`,
                original_url: `/uploads/photos/${originalFilename}`,
            });
        }

        res.status(201).json({
            message: 'Photos uploaded successfully',
            count: results.length,
            photos: results,
            filenames: results.map(r => r.filename)
        });
    } catch (err) {
        console.error('PHOTO UPLOAD ERROR:', err);
        next(err);
    }
};

exports.getPhotos = (req, res, next) => {
    try {
        const photos = db.prepare(`
            SELECT id, register_id, filename, thumb_filename, original_filename, created_at 
            FROM photos WHERE register_id = ? ORDER BY created_at DESC
        `).all(req.params.registerId || req.params.id);

        res.json(photos.map(p => {
            const thumb = p.thumb_filename || p.filename;
            const original = p.original_filename || p.filename;
            return {
                ...p,
                thumb_url: `/uploads/photos/${thumb}`,
                display_url: `/uploads/photos/${p.filename}`,
                original_url: `/uploads/photos/${original}`,
            };
        }));
    } catch (err) { next(err); }
};

exports.deletePhoto = (req, res) => {
    const { registerId, filename } = req.params;

    try {
        const stmt = db.prepare('SELECT * FROM photos WHERE register_id = ? AND filename = ?');
        const photo = stmt.get(registerId, filename);

        if (!photo) {
            return res.status(404).json({ message: 'Photo not found' });
        }

        db.prepare('DELETE FROM photos WHERE id = ?').run(photo.id);

        processDeletePhoto(
            photo.filename,
            photo.thumb_filename || photo.filename,
            photo.original_filename || photo.filename
        );

        res.json({ message: 'Photo deleted' });
    } catch (error) {
        console.error('Delete photo error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

exports.remove = (req, res, next) => {
    try {
        const photo = db.prepare('SELECT * FROM photos WHERE id = ?').get(req.params.photoId);
        if (!photo) return res.status(404).json({ error: 'Photo not found' });

        db.prepare('DELETE FROM photos WHERE id = ?').run(req.params.photoId);

        processDeletePhoto(
            photo.filename,
            photo.thumb_filename || photo.filename,
            photo.original_filename || photo.filename
        );

        res.json({ success: true });
    } catch (err) { next(err); }
};
