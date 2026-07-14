const UserCompliance = require('../models/UserCompliance');

exports.getCompliances = async (req, res, next) => {
  try {
    const { status, category, priority, search, page = 1, limit = 10 } = req.query;

    // Auto-mark overdue before returning
    await autoMarkOverdue(req.user._id);

    const query = { user: req.user._id };
    if (status) query.status = status;
    if (category) query.category = category;
    if (priority) query.priority = priority;
    if (search) query.title = { $regex: search, $options: 'i' };

    const total = await UserCompliance.countDocuments(query);
    const compliances = await UserCompliance.find(query)
      .populate('assignedTo', 'name email')
      .populate('complianceRule', 'governingBody filingLink')
      .sort({ priority: -1, dueDate: 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, compliances, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

exports.getComplianceStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Auto-mark overdue before computing stats
    await autoMarkOverdue(userId);

    const now = new Date();
    const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    // All counts computed dynamically — never stored manually
    const [total, completed, inProgress, pending, overdue, expiringSoon] = await Promise.all([
      UserCompliance.countDocuments({ user: userId, status: { $ne: 'not_applicable' } }),
      UserCompliance.countDocuments({ user: userId, status: 'completed' }),
      UserCompliance.countDocuments({ user: userId, status: 'in_progress' }),
      UserCompliance.countDocuments({ user: userId, status: 'pending' }),
      UserCompliance.countDocuments({ user: userId, status: 'overdue' }),
      UserCompliance.countDocuments({
        user: userId,
        dueDate: { $gte: now, $lte: thirtyDays },
        status: { $nin: ['completed', 'not_applicable'] },
      }),
    ]);

    // Compliance score = completed / total (excluding not_applicable)
    const score = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Monthly completed activity for chart
    const monthlyData = await UserCompliance.aggregate([
      { $match: { user: userId, status: 'completed', completedDate: { $exists: true, $ne: null } } },
      { $group: { _id: { month: { $month: '$completedDate' }, year: { $year: '$completedDate' } }, count: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]);

    res.json({
      success: true,
      stats: { total, completed, inProgress, pending, overdue, expiringSoon, percentage: score, monthlyData },
    });
  } catch (error) {
    next(error);
  }
};

exports.createCompliance = async (req, res, next) => {
  try {
    const compliance = await UserCompliance.create({ ...req.body, user: req.user._id, isCustom: true });
    res.status(201).json({ success: true, compliance });
  } catch (error) {
    next(error);
  }
};

exports.updateCompliance = async (req, res, next) => {
  try {
    const compliance = await UserCompliance.findOne({ _id: req.params.id, user: req.user._id });
    if (!compliance) return res.status(404).json({ success: false, message: 'Compliance not found' });

    const update = { ...req.body };

    // Set completedDate when marking complete
    if (update.status === 'completed' && compliance.status !== 'completed') {
      update.completedDate = new Date();
    }
    // Clear completedDate if un-completing
    if (update.status && update.status !== 'completed' && compliance.status === 'completed') {
      update.completedDate = null;
    }

    const updated = await UserCompliance.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json({ success: true, compliance: updated });
  } catch (error) {
    next(error);
  }
};

exports.deleteCompliance = async (req, res, next) => {
  try {
    const compliance = await UserCompliance.findOne({ _id: req.params.id, user: req.user._id });
    if (!compliance) return res.status(404).json({ success: false, message: 'Not found' });
    await compliance.deleteOne();
    res.json({ success: true, message: 'Deleted' });
  } catch (error) {
    next(error);
  }
};

exports.getCompliance = async (req, res, next) => {
  try {
    const compliance = await UserCompliance.findOne({ _id: req.params.id, user: req.user._id })
      .populate('assignedTo', 'name email')
      .populate('complianceRule');
    if (!compliance) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, compliance });
  } catch (error) {
    next(error);
  }
};

// ─── Auto-mark overdue ────────────────────────────────────────────────────────
// Finds all pending/in_progress compliances with a past dueDate and marks them overdue
async function autoMarkOverdue(userId) {
  await UserCompliance.updateMany(
    {
      user: userId,
      status: { $in: ['pending', 'in_progress'] },
      dueDate: { $lt: new Date() },
    },
    { $set: { status: 'overdue' } }
  );
}
