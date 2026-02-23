const express = require('express');
const router = express.Router();
const drive = require('../controllers/drive.controller');
const adminAuth = require('../middleware/adminAuth');

router.get('/status', adminAuth, drive.getStatus);
router.get('/oauth/start', adminAuth, drive.startOAuth);
router.get('/oauth/callback', drive.oauthCallback);
router.post('/disconnect', adminAuth, drive.disconnect);
router.post('/folder', adminAuth, drive.setFolder);
router.post('/upload/:registerId', adminAuth, drive.uploadRegister);
router.get('/upload-status/:registerId', adminAuth, drive.getRegisterUploadStatus);

module.exports = router;
