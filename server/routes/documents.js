const express = require('express');
const router = express.Router();
const { getDocuments, uploadDocument, deleteDocument, updateDocument, getExpiringDocuments, verifyDocument } = require('../controllers/documentController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/expiring', protect, getExpiringDocuments);
router.get('/', protect, getDocuments);
router.post('/', protect, upload.single('file'), uploadDocument);
router.put('/:id/verify', protect, verifyDocument);
router.put('/:id', protect, updateDocument);
router.delete('/:id', protect, deleteDocument);

module.exports = router;
