const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getJourney } = require('../controllers/journeyController');

router.get('/', protect, getJourney);

module.exports = router;
