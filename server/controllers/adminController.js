const User = require('../models/User');
const BusinessProfile = require('../models/BusinessProfile');
const UserCompliance = require('../models/UserCompliance');
const Document = require('../models/Document');
const ComplianceRule = require('../models/ComplianceRule');
const Notification = require('../models/Notification');
const RegulatoryUpdate = require('../models/RegulatoryUpdate');

exports.getAnalytics = async (req, res, next) => {
  try {
    const [totalUsers, totalCompliances, totalDocuments, totalRules] = await Promise.all([
      User.countDocuments(),
      UserCompliance.countDocuments(),
      Document.countDocuments(),
      ComplianceRule.countDocuments({ isActive: true }),
    ]);

    const complianceByStatus = await UserCompliance.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const usersByRole = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]);

    res.json({ success: true, analytics: { totalUsers, totalCompliances, totalDocuments, totalRules, complianceByStatus, usersByRole } });
  } catch (error) {
    next(error);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const query = {};
    if (search) query.$or = [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];

    const total = await User.countDocuments(query);
    const users = await User.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit));
    res.json({ success: true, users, total, pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'User deleted' });
  } catch (error) {
    next(error);
  }
};

exports.getComplianceRules = async (req, res, next) => {
  try {
    const rules = await ComplianceRule.find().sort({ createdAt: -1 });
    res.json({ success: true, rules });
  } catch (error) {
    next(error);
  }
};

exports.createComplianceRule = async (req, res, next) => {
  try {
    const rule = await ComplianceRule.create(req.body);
    res.status(201).json({ success: true, rule });
  } catch (error) {
    next(error);
  }
};

exports.updateComplianceRule = async (req, res, next) => {
  try {
    const rule = await ComplianceRule.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!rule) return res.status(404).json({ success: false, message: 'Rule not found' });
    res.json({ success: true, rule });
  } catch (error) {
    next(error);
  }
};

exports.deleteComplianceRule = async (req, res, next) => {
  try {
    await ComplianceRule.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Rule deleted' });
  } catch (error) {
    next(error);
  }
};

exports.broadcastNotification = async (req, res, next) => {
  try {
    const { title, message, type } = req.body;
    const notification = await Notification.create({ title, message, type: type || 'broadcast', isGlobal: true });
    res.status(201).json({ success: true, notification });
  } catch (error) {
    next(error);
  }
};
