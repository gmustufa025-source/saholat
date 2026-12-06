const cloudinary = require('../config/cloudinary');
const ProviderProfile = require('../models/ProviderProfile');
const User = require('../models/User');
const { emitUserNotification, emitGlobalEvent } = require('../sockets/socketHandler');

const uploadBufferToCloudinary = (fileBuffer, originalName) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'sahulat/provider-docs',
        resource_type: 'auto',
        public_id: `${Date.now()}-${originalName.replace(/\s+/g, '_')}`,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(fileBuffer);
  });
};

const applyForVerification = async (req, res) => {
  try {
    const { bio, categories, areas } = req.body;

    const parsedCategories = Array.isArray(categories)
      ? categories
      : typeof categories === 'string' && categories.trim()
      ? categories.split(',').map((c) => c.trim()).filter(Boolean)
      : [];

    const parsedAreas = Array.isArray(areas)
      ? areas
      : typeof areas === 'string' && areas.trim()
      ? areas.split(',').map((a) => a.trim()).filter(Boolean)
      : [];

    const uploadedDocs = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        try {
          if (
            process.env.CLOUDINARY_CLOUD_NAME &&
            process.env.CLOUDINARY_CLOUD_NAME !== 'demo'
          ) {
            const uploaded = await uploadBufferToCloudinary(file.buffer, file.originalname);
            uploadedDocs.push({
              fileName: file.originalname,
              fileUrl: uploaded.secure_url,
            });
          } else {
            const base64 = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
            uploadedDocs.push({
              fileName: file.originalname,
              fileUrl: base64,
            });
          }
        } catch (uploadErr) {
          const fallbackUrl = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
          uploadedDocs.push({
            fileName: file.originalname,
            fileUrl: fallbackUrl,
          });
        }
      }
    }

    let profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = new ProviderProfile({ user: req.user._id });
    }

    if (typeof bio === 'string') profile.bio = bio.trim();
    if (parsedCategories.length > 0) profile.categories = parsedCategories;
    if (parsedAreas.length > 0) profile.areas = parsedAreas;
    if (uploadedDocs.length > 0) {
      profile.documents = [...profile.documents, ...uploadedDocs];
    }

    profile.verificationStatus = 'pending';
    profile.rejectionReason = '';
    await profile.save();

    const admins = await User.find({ role: 'admin' }).select('_id');
    for (const admin of admins) {
      await emitUserNotification({
        userId: admin._id,
        message: `New provider verification submitted by ${req.user.name}`,
      });
    }

    emitGlobalEvent('provider_verification_updated', {
      providerId: req.user._id,
      verificationStatus: profile.verificationStatus,
    });

    res.status(200).json({
      message: 'Verification details submitted successfully',
      profile,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to submit verification', error: error.message });
  }
};

const getMyProviderProfile = async (req, res) => {
  try {
    let profile = await ProviderProfile.findOne({ user: req.user._id }).populate(
      'user',
      'name email role'
    );

    if (!profile) {
      profile = await ProviderProfile.create({ user: req.user._id });
      profile = await profile.populate('user', 'name email role');
    }

    res.json({ profile });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load provider profile', error: error.message });
  }
};

module.exports = { applyForVerification, getMyProviderProfile };