const { google } = require('googleapis');
const { google: googleConfig } = require('../config');
const db = require('../db/database');

const createOAuthClient = () => {
    return new google.auth.OAuth2(
        googleConfig.clientId,
        googleConfig.clientSecret,
        googleConfig.redirectUri
    );
};

const getAuthUrl = () => {
    const client = createOAuthClient();
    return client.generateAuthUrl({
        access_type: 'offline',
        prompt: 'consent',
        scope: ['https://www.googleapis.com/auth/drive.file',
            'https://www.googleapis.com/auth/userinfo.email'],
    });
};

const getAuthenticatedClient = () => {
    const config = db.prepare('SELECT * FROM google_drive_config WHERE id = 1').get();
    if (!config || !config.access_token) throw new Error('Google Drive not connected');

    const client = createOAuthClient();
    client.setCredentials({
        access_token: config.access_token,
        refresh_token: config.refresh_token,
        expiry_date: config.token_expiry,
    });

    // Auto-refresh handler
    client.on('tokens', (tokens) => {
        const update = db.prepare(`
            UPDATE google_drive_config SET
                access_token = ?,
                token_expiry = ?
            WHERE id = 1
        `);
        update.run(tokens.access_token, tokens.expiry_date);
    });

    return client;
};

const createDriveFolder = async (drive, name, parentId = null) => {
    const meta = {
        name,
        mimeType: 'application/vnd.google-apps.folder',
    };
    if (parentId) meta.parents = [parentId];
    const res = await drive.files.create({
        requestBody: meta,
        fields: 'id, webViewLink',
    });
    return res.data;
};

const uploadFileToDrive = async (drive, filePath, fileName, mimeType, parentId) => {
    const fs = require('fs');
    const res = await drive.files.create({
        requestBody: {
            name: fileName,
            parents: [parentId],
        },
        media: {
            mimeType,
            body: fs.createReadStream(filePath),
        },
        fields: 'id',
    });
    return res.data;
};

module.exports = { createOAuthClient, getAuthUrl, getAuthenticatedClient, createDriveFolder, uploadFileToDrive };
