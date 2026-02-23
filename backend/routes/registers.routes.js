const express = require('express');
const router = express.Router();
const registersController = require('../controllers/registers.controller');
const adminAuth = require('../middleware/adminAuth');

// Public route
router.post('/validate', registersController.validateRegister);

// Admin routes
router.get('/', adminAuth, registersController.getAllRegisters);
router.post('/', adminAuth, registersController.createRegister);
router.put('/:id', adminAuth, registersController.updateRegister);
router.delete('/:id', adminAuth, registersController.deleteRegister);

module.exports = router;
