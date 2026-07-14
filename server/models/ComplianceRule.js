const mongoose = require('mongoose');

const complianceRuleSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: {
    type: String,
    required: true,
    enum: ['tax', 'labor', 'environmental', 'food_safety', 'fire_safety', 'trade', 'factory', 'professional', 'other'],
  },
  applicableIndustries: [{ type: String }],
  applicableBusinessTypes: [{ type: String }],
  applicableTurnover: [{ type: String }],
  applicableEmployeeCount: [{ type: String }],
  applicableStates: [{ type: String }],
  frequency: {
    type: String,
    enum: ['one_time', 'monthly', 'quarterly', 'half_yearly', 'annually'],
    default: 'annually',
  },
  priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  penalty: { type: String },
  governingBody: { type: String },
  filingLink: { type: String },
  requiredDocuments: [{ type: String }],
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('ComplianceRule', complianceRuleSchema);
