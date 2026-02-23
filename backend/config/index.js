require('dotenv').config();
const path = require('path');

const DATA_PATH = process.env.DATA_PATH
    ? process.env.DATA_PATH
    : path.join(__dirname, '../data');

console.log('[config] DATA_PATH:', DATA_PATH);

module.exports = {
    port: process.env.PORT || 3000,
    sessionSecret: process.env.SESSION_SECRET || 'change-this-secret',
    dataPath: DATA_PATH,
    DATA_PATH: DATA_PATH,
    google: {
        clientId: process.env.GOOGLE_CLIENT_ID || null,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET || null,
        redirectUri: process.env.GOOGLE_REDIRECT_URI || null,
    }
};
