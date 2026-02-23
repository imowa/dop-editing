const express = require('express');
const router = express.Router();
const photosController = require('../controllers/photos.controller');
const adminAuth = require('../middleware/adminAuth');
const { uploadPhotos } = require('../middleware/uploadMiddleware');

// Admin routes
router.post('/upload/:registerId', adminAuth, uploadPhotos.array('photos', 10), photosController.uploadPhotos);
router.delete('/:registerId/:filename', adminAuth, photosController.deletePhoto);

// Public routes
router.delete('/:photoId', adminAuth, photosController.remove);
router.get('/:registerId', photosController.getPhotos);

module.exports = router;
