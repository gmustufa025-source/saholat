const Service = require('../models/Service');
const ProviderProfile = require('../models/ProviderProfile');

const getServices = async (req, res) => {
  try {
    const { category, search, area } = req.query;
    const query = {};

    if (category && category !== 'All') {
      query.category = { $regex: new RegExp(`^${category.trim()}$`, 'i') };
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }

    let services = await Service.find(query)
      .populate('provider', 'name email')
      .sort({ createdAt: -1 });

    if (area && area.trim()) {
      const profiles = await ProviderProfile.find({
        areas: { $regex: new RegExp(area.trim(), 'i') },
        verificationStatus: 'verified',
      }).select('user');

      const verifiedProviderIds = new Set(profiles.map((p) => String(p.user)));
      services = services.filter(
        (s) => s.provider && verifiedProviderIds.has(String(s.provider._id))
      );
    }

    res.json({ services });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch services', error: error.message });
  }
};

const createService = async (req, res) => {
  try {
    const { title, category, description, price, providerId } = req.body;

    if (!title || !category || price === undefined) {
      return res.status(400).json({ message: 'Title, category, and price are required' });
    }

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ message: 'Price must be a positive number' });
    }

    if (req.user.role === 'provider') {
      const profile = await ProviderProfile.findOne({ user: req.user._id });
      if (!profile || profile.verificationStatus !== 'verified') {
        return res.status(403).json({
          message: 'Only verified providers can publish services',
        });
      }
    }

    const assignedProvider =
      req.user.role === 'admin' && providerId ? providerId : req.user._id;

    const service = await Service.create({
      title: title.trim(),
      category: category.trim(),
      description: description ? description.trim() : '',
      price: numericPrice,
      provider: assignedProvider,
    });

    const populated = await service.populate('provider', 'name email');

    res.status(201).json({
      message: 'Service created successfully',
      service: populated,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create service', error: error.message });
  }
};

module.exports = { getServices, createService };