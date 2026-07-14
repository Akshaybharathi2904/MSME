const express = require('express');
const router = express.Router();
const { getUpdates, getUpdate, createUpdate, updateUpdate, deleteUpdate } = require('../controllers/regulatoryController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, getUpdates);
router.get('/:id', protect, getUpdate);
router.post('/', protect, authorize('admin'), createUpdate);
router.put('/:id', protect, authorize('admin'), updateUpdate);
router.delete('/:id', protect, authorize('admin'), deleteUpdate);

module.exports = router;
