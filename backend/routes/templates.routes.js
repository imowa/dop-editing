const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/templates.controller');
const adminAuth = require('../middleware/adminAuth');
const { uploadTemplate } = require('../middleware/uploadMiddleware');

// ---------------------------------------------------------
// STATIC/NON-ID ROUTES (Must precede /:id)
// ---------------------------------------------------------

// Public
router.get('/', ctrl.list);

// Admin — template CRUD
router.post('/', adminAuth, uploadTemplate.single('file'), ctrl.create);

// Slots — linked to version
router.get('/versions/:versionId/slots', ctrl.getSlots);
router.post('/versions/:versionId/slots', adminAuth, ctrl.saveSlots);

// ---------------------------------------------------------
// DYNAMIC ID ROUTES
// ---------------------------------------------------------

// Admin — version management
router.get('/:id/versions', adminAuth, ctrl.listVersions);
router.post('/:id/versions', adminAuth, uploadTemplate.single('file'), ctrl.addVersion);
router.put('/:id/versions/:versionId/set-current', adminAuth, ctrl.setCurrentVersion);
router.put('/:id/versions/:versionId/archive', adminAuth, ctrl.archiveVersion);

// Background color
router.put('/:id/bg-color', adminAuth, ctrl.updateBgColor);

// Base template operations
router.get('/:id', ctrl.getOne);
router.put('/:id', adminAuth, ctrl.update);
router.delete('/:id', adminAuth, ctrl.remove);

module.exports = router;
