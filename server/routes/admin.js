const express = require('express');
const router = express.Router();
const {
  getAnalytics, getUsers, updateUser, deleteUser,
  getComplianceRules, createComplianceRule, updateComplianceRule,
  deleteComplianceRule, broadcastNotification
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

router.get('/analytics', getAnalytics);
router.get('/users', getUsers);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.get('/compliance-rules', getComplianceRules);
router.post('/compliance-rules', createComplianceRule);
router.put('/compliance-rules/:id', updateComplianceRule);
router.delete('/compliance-rules/:id', deleteComplianceRule);
router.post('/broadcast', broadcastNotification);

module.exports = router;
