const UserCompliance = require('../models/UserCompliance');
const Document = require('../models/Document');
const BusinessProfile = require('../models/BusinessProfile');
const { autoMarkOverdue } = require('../utils/complianceHelper');

const JOURNEY_STEPS = [
  { key: 'profile', label: 'Business Profile Setup' },
  { key: 'generated', label: 'Compliance Generated' },
  { key: 'document_upload', label: 'Upload Required Document' },
  { key: 'auto_filled', label: 'Document Details Verified' },
  { key: 'in_progress', label: 'Compliance In Progress' },
  { key: 'verification', label: 'Compliance Verification' },
  { key: 'completed', label: 'Completed' },
];

function getComplianceStep(compliance, hasDocument) {
  if (compliance.status === 'completed') return 6;
  if (compliance.status === 'in_progress') return hasDocument ? 5 : 4;
  if (hasDocument) return 3;
  return 2; // generated, waiting for document
}

exports.getJourney = async (req, res, next) => {
  try {
    const userId = req.user._id;

    await autoMarkOverdue(userId);

    const [profile, compliances, documents] = await Promise.all([
      BusinessProfile.findOne({ user: userId }),
      UserCompliance.find({ user: userId, status: { $ne: 'not_applicable' } })
        .sort({ priority: -1, dueDate: 1 }),
      Document.find({ user: userId }).select('compliance category title'),
    ]);

    const profileComplete = profile?.isProfileComplete || false;

    // Map compliance _id → document
    const docByCompliance = new Map();
    documents.forEach(d => {
      if (d.compliance) docByCompliance.set(d.compliance.toString(), d);
    });

    const journeyItems = compliances.map(c => {
      const hasDoc = docByCompliance.has(c._id.toString());
      const currentStep = profileComplete ? getComplianceStep(c, hasDoc) : 0;
      return {
        _id: c._id,
        title: c.title,
        category: c.category,
        status: c.status,
        priority: c.priority,
        dueDate: c.dueDate,
        governingBody: c.governingBody,
        filingLink: c.filingLink,
        steps: JOURNEY_STEPS,
        currentStep,
        hasDocument: hasDoc,
        document: hasDoc ? docByCompliance.get(c._id.toString()) : null,
      };
    });

    // Today's next task = highest priority pending/overdue item
    const nextTask = journeyItems.find(j => ['pending', 'overdue', 'in_progress'].includes(j.status));

    // Recommendations: top 3 pending/overdue by priority
    const recommendations = journeyItems
      .filter(j => j.status !== 'completed')
      .slice(0, 3)
      .map(j => ({
        _id: j._id,
        title: j.title,
        status: j.status,
        priority: j.priority,
        action: j.status === 'in_progress' ? 'Verify & Complete' : j.hasDocument ? 'Review Document' : 'Upload Document',
        estimatedTime: j.priority === 'critical' ? '1-2 days' : j.priority === 'high' ? '3-5 days' : '1 week',
      }));

    const stats = {
      total: journeyItems.length,
      completed: journeyItems.filter(j => j.status === 'completed').length,
      inProgress: journeyItems.filter(j => j.status === 'in_progress').length,
      pending: journeyItems.filter(j => j.status === 'pending').length,
      overdue: journeyItems.filter(j => j.status === 'overdue').length,
    };

    res.json({
      success: true,
      profileComplete,
      journeyItems,
      nextTask,
      recommendations,
      stats,
    });
  } catch (error) {
    next(error);
  }
};
