const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: {
    type: String,
    enum: ['reminder', 'overdue', 'expiry', 'update', 'system', 'broadcast'],
    default: 'system',
  },
  isRead: { type: Boolean, default: false },
  isGlobal: { type: Boolean, default: false },
  relatedCompliance: { type: mongoose.Schema.Types.ObjectId, ref: 'UserCompliance' },
  relatedDocument: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
  actionUrl: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
