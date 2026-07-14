const mongoose = require('mongoose');

const regulatoryUpdateSchema = new mongoose.Schema({
  title: { type: String, required: true },
  summary: { type: String, required: true },
  content: { type: String },
  sector: {
    type: String,
    enum: ['all', 'manufacturing', 'food', 'it', 'retail', 'construction', 'healthcare', 'finance', 'other'],
    default: 'all',
  },
  category: { type: String, enum: ['gst', 'labor', 'environmental', 'trade', 'tax', 'other'], default: 'other' },
  source: { type: String },
  sourceUrl: { type: String },
  effectiveDate: { type: Date },
  publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isActive: { type: Boolean, default: true },
  tags: [{ type: String }],
}, { timestamps: true });

module.exports = mongoose.model('RegulatoryUpdate', regulatoryUpdateSchema);
