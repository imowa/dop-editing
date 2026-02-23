const path = require('path');
const fs = require('fs');
const { google } = require('googleapis');
const db = require('../db/database');
const { DATA_PATH } = require('../config');
const {
    createOAuthClient,
    getAuthUrl,
    getAuthenticatedClient,
    createDriveFolder,
    uploadFileToDrive,
} = require('../utils/googleDrive');

exports.getStatus = (req, res) => {
    try {
        const config = db.prepare(
            'SELECT connected_email, connected_at, drive_folder_id, drive_folder_name FROM google_drive_config WHERE id = 1'
        ).get();
        const connected = !!(config && config.connected_email);
        res.json({ connected, ...(config || {}) });
    } catch (err) {
        console.error('GET /drive/status error:', err);
        res.status(500).json({ error: err.message });
    }
};

exports.startOAuth = (req, res) => {
    const url = getAuthUrl();
    res.redirect(url);
};

exports.oauthCallback = async (req, res) => {
    const { code } = req.query;
    if (!code) return res.status(400).json({ error: 'No code provided' });

    try {
        const client = createOAuthClient();
        const { tokens } = await client.getToken(code);
        client.setCredentials(tokens);

        // Get connected user email
        const oauth2 = google.oauth2({ version: 'v2', auth: client });
        const { data: userInfo } = await oauth2.userinfo.get();

        db.prepare(`
            UPDATE google_drive_config SET
                access_token = ?,
                refresh_token = ?,
                token_expiry = ?,
                connected_at = datetime('now'),
                connected_email = ?
            WHERE id = 1
        `).run(tokens.access_token, tokens.refresh_token, tokens.expiry_date, userInfo.email);

        // Redirect back to admin panel with success flag
        res.redirect('/admin/registers?drive=connected');
    } catch (err) {
        console.error('OAuth callback error:', err);
        res.redirect('/admin/registers?drive=error');
    }
};

exports.disconnect = (req, res) => {
    db.prepare(`
        UPDATE google_drive_config SET
            access_token = NULL,
            refresh_token = NULL,
            token_expiry = NULL,
            connected_at = NULL,
            connected_email = NULL
        WHERE id = 1
    `).run();
    res.json({ success: true });
};

exports.setFolder = async (req, res) => {
    const { folderName } = req.body;
    if (!folderName) return res.status(400).json({ error: 'folderName is required' });

    try {
        const auth = getAuthenticatedClient();
        const drive = google.drive({ version: 'v3', auth });
        const folder = await createDriveFolder(drive, folderName);

        db.prepare(`
            UPDATE google_drive_config SET drive_folder_id = ?, drive_folder_name = ? WHERE id = 1
        `).run(folder.id, folderName);

        res.json({ success: true, folder_id: folder.id });
    } catch (err) {
        console.error('Set folder error:', err);
        res.status(500).json({ error: err.message });
    }
};

exports.uploadRegister = async (req, res) => {
    const { registerId } = req.params;

    try {
        const register = db.prepare('SELECT * FROM registers WHERE id = ?').get(registerId);
        if (!register) return res.status(404).json({ error: 'Register not found' });

        const driveConfig = db.prepare('SELECT * FROM google_drive_config WHERE id = 1').get();
        if (!driveConfig || !driveConfig.access_token) {
            return res.status(400).json({ error: 'Google Drive not connected' });
        }
        if (!driveConfig.drive_folder_id) {
            return res.status(400).json({ error: 'No Drive folder configured' });
        }

        const photos = db.prepare('SELECT * FROM photos WHERE register_id = ?').all(registerId);
        if (photos.length === 0) return res.status(400).json({ error: 'No photos found for this register' });

        const auth = getAuthenticatedClient();
        const drive = google.drive({ version: 'v3', auth });

        // Create register folder inside parent
        const registerFolder = await createDriveFolder(drive, register.register_number, driveConfig.drive_folder_id);

        let uploadedCount = 0;

        for (const photo of photos) {
            const originalPath = path.join(DATA_PATH, 'photos', photo.original_filename);

            if (fs.existsSync(originalPath)) {
                const ext = path.extname(photo.original_filename).toLowerCase();
                const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
                await uploadFileToDrive(
                    drive,
                    originalPath,
                    path.basename(photo.original_filename),
                    mime,
                    registerFolder.id  // upload flat into the register folder, no subfolder
                );
                uploadedCount++;
            } else {
                console.warn(`Original not found on disk, skipping: ${originalPath}`);
            }
        }

        // Record in DB
        db.prepare(`
            INSERT INTO register_drive_uploads (register_id, drive_folder_id, drive_folder_url, photo_count)
            VALUES (?, ?, ?, ?)
        `).run(registerId, registerFolder.id, registerFolder.webViewLink, uploadedCount);

        res.json({
            success: true,
            folder_url: registerFolder.webViewLink,
            photo_count: uploadedCount,
        });
    } catch (err) {
        console.error('Upload register error:', err);
        res.status(500).json({ error: err.message });
    }
};

exports.getRegisterUploadStatus = (req, res) => {
    const { registerId } = req.params;
    const upload = db.prepare(`
        SELECT * FROM register_drive_uploads 
        WHERE register_id = ? 
        ORDER BY uploaded_at DESC LIMIT 1
    `).get(registerId);
    res.json({ uploaded: !!upload, ...upload });
};
