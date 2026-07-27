const UserCompliance = require('../models/UserCompliance');
const Document = require('../models/Document');
const BusinessProfile = require('../models/BusinessProfile');
const { autoMarkOverdue } = require('../utils/complianceHelper');

exports.generateReport = async (req, res, next) => {
  try {
    const { type } = req.params;
    const userId = req.user._id;

    await autoMarkOverdue(userId);

    const profile = await BusinessProfile.findOne({ user: userId });

    let data = {};

    if (type === 'compliance_status') {
      const compliances = await UserCompliance.find({ user: userId }).populate('complianceRule', 'governingBody');
      const stats = {
        total: compliances.length,
        completed: compliances.filter(c => c.status === 'completed').length,
        pending: compliances.filter(c => c.status === 'pending').length,
        overdue: compliances.filter(c => c.status === 'overdue').length,
      };
      data = { type, profile, compliances, stats };
    } else if (type === 'pending_compliance') {
      const compliances = await UserCompliance.find({ user: userId, status: { $in: ['pending', 'in_progress'] } }).sort({ dueDate: 1 });
      data = { type, profile, compliances };
    } else if (type === 'expiring_documents') {
      const thirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const documents = await Document.find({ user: userId, expiryDate: { $lte: thirtyDays } }).sort({ expiryDate: 1 });
      data = { type, profile, documents };
    } else if (type === 'audit_summary') {
      const [compliances, documents] = await Promise.all([
        UserCompliance.find({ user: userId }),
        Document.find({ user: userId }),
      ]);
      data = { type, profile, compliances, documents };
    }

    res.json({ success: true, reportData: data, generatedAt: new Date() });
  } catch (error) {
    next(error);
  }
};
