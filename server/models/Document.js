const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  category: {
    type: String,
    required: true,
    enum: ['gst', 'pan', 'trade_license', 'factory_license', 'fire_safety', 'pollution', 'fssai', 'epf', 'esi', 'shops_establishment', 'professional_tax', 'other'],
  },
  fileUrl: { type: String, required: true },
  filePublicId: { type: String },
  fileName: { type: String },
  fileSize: { type: Number },
  mimeType: { type: String },
  uploadDate: { type: Date, default: Date.now },
  expiryDate: { type: Date },
  issueDate: { type: Date },
  issuingAuthority: { type: String },
  documentNumber: { type: String },
  notes: { type: String },
  isExpired: { type: Boolean, default: false },
  compliance: { type: mongoose.Schema.Types.ObjectId, ref: 'UserCompliance' },
  verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  aiExtracted: { type: Boolean, default: false },
  renewalDate: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('Document', documentSchema);
