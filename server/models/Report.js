const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  type: {
    type: String,
    enum: ['compliance_status', 'pending_compliance', 'expiring_documents', 'audit_summary'],
    required: true,
  },
  fileUrl: { type: String },
  generatedAt: { type: Date, default: Date.now },
  parameters: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);
