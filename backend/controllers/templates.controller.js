const path = require('path');
const db = require('../db/database');
const config = require('../config');

module.exports = {

    // List all active templates (public — returns current version info)
    list: (req, res, next) => {
        try {
            const templates = db.prepare(`
                SELECT t.id, t.name, t.bg_color, t.is_active, t.created_at,
                       v.id as version_id, v.filename, v.version_number
                FROM templates t
                LEFT JOIN template_versions v ON v.template_id = t.id AND v.is_current = 1
                WHERE t.is_active = 1
                ORDER BY t.created_at DESC
            `).all();

            // Add slot count per version
            const result = templates.map(t => ({
                ...t,
                slot_count: t.version_id
                    ? db.prepare('SELECT COUNT(*) as c FROM template_slots WHERE version_id = ?')
                        .get(t.version_id)?.c || 0
                    : 0,
            }));

            res.json(result);
        } catch (err) { next(err); }
    },

    // Get single template with current version slots (public)
    getOne: (req, res, next) => {
        try {
            const template = db.prepare('SELECT * FROM templates WHERE id = ?').get(req.params.id);
            if (!template) return res.status(404).json({ error: 'Template not found' });

            const version = db.prepare(
                'SELECT * FROM template_versions WHERE template_id = ? AND is_current = 1'
            ).get(req.params.id);

            const slots = version
                ? db.prepare('SELECT * FROM template_slots WHERE version_id = ? ORDER BY slot_index')
                    .all(version.id)
                : [];

            res.json({ ...template, version, slots });
        } catch (err) { next(err); }
    },

    // Create new template with first version
    create: async (req, res, next) => {
        try {
            if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

            const name = req.body.name;
            const bg_color = req.body.bg_color || '#ffffff';

            if (!name) return res.status(400).json({ error: 'Template name required' });

            const { processTemplate } = require('../utils/imageProcessor');
            const { displayFilename } = await processTemplate(req.file.path, req.file.filename);

            // ✅ INSERT into templates — NO filename here
            const tmpl = db.prepare(
                'INSERT INTO templates (name, bg_color, is_active) VALUES (?, ?, 1)'
            ).run(name, bg_color);

            // ✅ filename goes into template_versions only
            const version = db.prepare(
                'INSERT INTO template_versions (template_id, version_number, filename, is_current) VALUES (?, 1, ?, 1)'
            ).run(tmpl.lastInsertRowid, displayFilename);

            res.json({
                id: tmpl.lastInsertRowid,
                name,
                bg_color,
                version_id: version.lastInsertRowid,
                filename: displayFilename,
                version_number: 1,
            });
        } catch (err) {
            console.error('CREATE ERROR:', err);
            next(err);
        }
    },

    // Update template name
    update: (req, res, next) => {
        try {
            db.prepare('UPDATE templates SET name = ? WHERE id = ?')
                .run(req.body.name, req.params.id);
            res.json({ success: true });
        } catch (err) { next(err); }
    },

    // Update background color
    updateBgColor: (req, res, next) => {
        try {
            db.prepare('UPDATE templates SET bg_color = ? WHERE id = ?')
                .run(req.body.bg_color, req.params.id);
            res.json({ success: true });
        } catch (err) { next(err); }
    },

    // Soft delete template and remove all files
    remove: (req, res, next) => {
        try {
            const { deleteTemplate } = require('../utils/imageProcessor');

            // Get all versions to delete files
            const versions = db.prepare('SELECT filename FROM template_versions WHERE template_id = ?').all(req.params.id);

            versions.forEach(v => {
                // Template filename is based on display_filename (with _display.png)
                // We know original filename is without _display.png
                const originalFilename = v.filename.replace('_display.png', '.png');
                deleteTemplate(v.filename, originalFilename);
            });

            db.prepare('UPDATE templates SET is_active = 0 WHERE id = ?').run(req.params.id);
            res.json({ success: true });
        } catch (err) { next(err); }
    },

    // List all versions for a template (admin)
    listVersions: (req, res, next) => {
        try {
            const versions = db.prepare(
                'SELECT * FROM template_versions WHERE template_id = ? ORDER BY version_number DESC'
            ).all(req.params.id);

            const result = versions.map(v => ({
                ...v,
                slot_count: db.prepare('SELECT COUNT(*) as c FROM template_slots WHERE version_id = ?')
                    .get(v.id)?.c || 0,
            }));

            res.json(result);
        } catch (err) { next(err); }
    },

    // Upload new version PNG
    addVersion: async (req, res, next) => {
        try {
            if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

            const { processTemplate } = require('../utils/imageProcessor');
            const { displayFilename } = await processTemplate(req.file.path, req.file.filename);

            const lastVersion = db.prepare(
                'SELECT MAX(version_number) as max FROM template_versions WHERE template_id = ?'
            ).get(req.params.id);

            const nextVersion = (lastVersion?.max || 0) + 1;

            const version = db.prepare(
                'INSERT INTO template_versions (template_id, version_number, filename, is_current) VALUES (?, ?, ?, 0)'
            ).run(req.params.id, nextVersion, displayFilename);

            res.json({
                id: version.lastInsertRowid,
                version_number: nextVersion,
                filename: displayFilename,
                is_current: 0,
            });
        } catch (err) { next(err); }
    },

    // Set a version as current (makes all others not current)
    setCurrentVersion: (req, res, next) => {
        try {
            db.prepare('UPDATE template_versions SET is_current = 0 WHERE template_id = ?')
                .run(req.params.id);
            db.prepare('UPDATE template_versions SET is_current = 1 WHERE id = ?')
                .run(req.params.versionId);
            res.json({ success: true });
        } catch (err) { next(err); }
    },

    // Archive a version (is_current = 0, stays in DB, but we keep files around for history, 
    // OR we could delete them. Since it's 'archive' and not delete, we might just leave the files.
    // If the user expects to save space, let's keep it as is for now since "archive" implies non-destructive)
    archiveVersion: (req, res, next) => {
        try {
            db.prepare('UPDATE template_versions SET is_current = 0 WHERE id = ?')
                .run(req.params.versionId);
            res.json({ success: true });
        } catch (err) { next(err); }
    },

    // Get slots for a specific version
    getSlots: (req, res, next) => {
        try {
            const slots = db.prepare(
                'SELECT * FROM template_slots WHERE version_id = ? ORDER BY slot_index'
            ).all(req.params.versionId);
            res.json(slots);
        } catch (err) { next(err); }
    },

    // Save slots for a specific version (replaces all)
    saveSlots: (req, res, next) => {
        try {
            const { slots } = req.body;
            const versionId = req.params.versionId;

            db.prepare('DELETE FROM template_slots WHERE version_id = ?').run(versionId);

            const insert = db.prepare(`
        INSERT INTO template_slots
          (version_id, template_id, slot_index, shape_type, x, y, width, height, radius)
        VALUES (?, (SELECT template_id FROM template_versions WHERE id = ?), ?, ?, ?, ?, ?, ?, ?)
      `);

            for (const slot of slots) {
                insert.run(
                    versionId, versionId,
                    slot.slot_index,
                    slot.shape_type || 'rectangle',
                    slot.x, slot.y, slot.width, slot.height,
                    slot.radius || 0
                );
            }

            res.json({ success: true, count: slots.length });
        } catch (err) { next(err); }
    },
};
