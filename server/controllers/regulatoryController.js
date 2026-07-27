const RegulatoryUpdate = require('../models/RegulatoryUpdate');

exports.getUpdates = async (req, res, next) => {
  try {
    const { sector, category, page = 1, limit = 10 } = req.query;
    const query = { isActive: true };
    if (sector && sector !== 'all') query.sector = sector;
    if (category) query.category = category;

    const total = await RegulatoryUpdate.countDocuments(query);
    const updates = await RegulatoryUpdate.find(query)
      .populate('publishedBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, updates, total, pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

exports.getUpdate = async (req, res, next) => {
  try {
    const update = await RegulatoryUpdate.findById(req.params.id).populate('publishedBy', 'name');
    if (!update) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, update });
  } catch (error) {
    next(error);
  }
};

exports.createUpdate = async (req, res, next) => {
  try {
    const update = await RegulatoryUpdate.create({ ...req.body, publishedBy: req.user._id });
    res.status(201).json({ success: true, update });
  } catch (error) {
    next(error);
  }
};

exports.updateUpdate = async (req, res, next) => {
  try {
    const update = await RegulatoryUpdate.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!update) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, update });
  } catch (error) {
    next(error);
  }
};

exports.deleteUpdate = async (req, res, next) => {
  try {
    await RegulatoryUpdate.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Deleted' });
  } catch (error) {
    next(error);
  }
};
