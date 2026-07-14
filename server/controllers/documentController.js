const Document = require('../models/Document');
const cloudinary = require('../config/cloudinary');

exports.getDocuments = async (req, res, next) => {
  try {
    const { category, search, page = 1, limit = 10 } = req.query;
    const query = { user: req.user._id };
    if (category) query.category = category;
    if (search) query.title = { $regex: search, $options: 'i' };

    const total = await Document.countDocuments(query);
    const documents = await Document.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, documents, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

exports.uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    const doc = await Document.create({
      user: req.user._id,
      title: req.body.title || req.file.originalname,
      category: req.body.category || 'other',
      fileUrl: req.file.path,
      filePublicId: req.file.filename,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      expiryDate: req.body.expiryDate,
      issueDate: req.body.issueDate,
      issuingAuthority: req.body.issuingAuthority,
      documentNumber: req.body.documentNumber,
      notes: req.body.notes,
      compliance: req.body.compliance,
    });

    res.status(201).json({ success: true, document: doc });
  } catch (error) {
    next(error);
  }
};

exports.deleteDocument = async (req, res, next) => {
  try {
    const doc = await Document.findOne({ _id: req.params.id, user: req.user._id });
    if (!doc) return res.status(404).json({ success: false, message: 'Not found' });

    if (doc.filePublicId) {
      await cloudinary.uploader.destroy(doc.filePublicId, { resource_type: 'raw' });
    }
    await doc.deleteOne();
    res.json({ success: true, message: 'Document deleted' });
  } catch (error) {
    next(error);
  }
};

exports.updateDocument = async (req, res, next) => {
  try {
    const doc = await Document.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true }
    );
    if (!doc) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, document: doc });
  } catch (error) {
    next(error);
  }
};

exports.getExpiringDocuments = async (req, res, next) => {
  try {
    const thirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const documents = await Document.find({
      user: req.user._id,
      expiryDate: { $lte: thirtyDays, $gte: new Date() },
    }).sort({ expiryDate: 1 });
    res.json({ success: true, documents });
  } catch (error) {
    next(error);
  }
};
