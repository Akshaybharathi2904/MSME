const express = require('express');
const router = express.Router();
const { getNotifications, markAsRead, markOneAsRead, deleteNotification } = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getNotifications);
router.put('/read-all', protect, markAsRead);
router.put('/:id/read', protect, markOneAsRead);
router.delete('/:id', protect, deleteNotification);

module.exports = router;
