const express = require('express');
const router = express.Router();
const {
  getCompliances, getComplianceStats, createCompliance,
  updateCompliance, deleteCompliance, getCompliance
} = require('../controllers/complianceController');
const { protect } = require('../middleware/auth');

router.get('/stats', protect, getComplianceStats);
router.get('/', protect, getCompliances);
router.post('/', protect, createCompliance);
router.get('/:id', protect, getCompliance);
router.put('/:id', protect, updateCompliance);
router.delete('/:id', protect, deleteCompliance);

module.exports = router;
