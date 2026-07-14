const express = require('express');
const router = express.Router();
const { getProfile, createOrUpdateProfile } = require('../controllers/businessController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getProfile);
router.post('/', protect, createOrUpdateProfile);
router.put('/', protect, createOrUpdateProfile);

module.exports = router;
