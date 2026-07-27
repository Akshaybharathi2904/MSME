const express = require('express');
const router = express.Router();
const multer = require('multer');
const { protect } = require('../middleware/auth');
const { analyzeDocument, confirmUpload } = require('../controllers/documentAIController');

const memStorage = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.post('/analyze', protect, memStorage.single('file'), analyzeDocument);
router.post('/confirm', protect, confirmUpload);

module.exports = router;
