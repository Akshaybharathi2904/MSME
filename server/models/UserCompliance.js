const mongoose = require('mongoose');

const userComplianceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  complianceRule: { type: mongoose.Schema.Types.ObjectId, ref: 'ComplianceRule' },
  title: { type: String, required: true },
  description: { type: String },
  category: { type: String },
  frequency: { type: String, enum: ['one_time', 'monthly', 'quarterly', 'half_yearly', 'annually'], default: 'annually' },
  governingBody: { type: String },
  filingLink: { type: String },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'overdue', 'not_applicable'],
    default: 'pending',
  },
  priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  dueDate: { type: Date },
  renewalDate: { type: Date },
  completedDate: { type: Date },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: { type: String },
  reminderSent: { type: Boolean, default: false },
  attachments: [{ type: String }],
  isCustom: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('UserCompliance', userComplianceSchema);
