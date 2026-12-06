const ProviderProfile = require('../models/ProviderProfile');
const User = require('../models/User');
const Booking = require('../models/Booking');
const { emitUserNotification, emitGlobalEvent } = require('../sockets/socketHandler');

const getAdminProviders = async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = {};

    if (status && status !== 'All') {
      query.verificationStatus = status.toLowerCase();
    }

    let profiles = await ProviderProfile.find(query)
      .populate('user', 'name email role createdAt')
      .sort({ updatedAt: -1 });

    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      profiles = profiles.filter((p) => {
        const nameMatch = p.user?.name?.toLowerCase().includes(term);
        const emailMatch = p.user?.email?.toLowerCase().includes(term);
        const areaMatch = p.areas?.some((a) => a.toLowerCase().includes(term));
        const catMatch = p.categories?.some((c) => c.toLowerCase().includes(term));
        return nameMatch || emailMatch || areaMatch || catMatch;
      });
    }

    res.json({ providers: profiles });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load provider applications', error: error.message });
  }
};

const verifyProvider = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;

    if (!['verified', 'rejected'].includes(status)) {
      return res
        .status(400)
        .json({ message: 'Status must be either "verified" or "rejected"' });
    }

    if (status === 'rejected' && (!rejectionReason || !rejectionReason.trim())) {
      return res
        .status(400)
        .json({ message: 'Rejection reason is required when rejecting a provider' });
    }

    const profile = await ProviderProfile.findById(req.params.id).populate(
      'user',
      'name email'
    );

    if (!profile) {
      return res.status(404).json({ message: 'Provider profile not found' });
    }

    profile.verificationStatus = status;
    profile.rejectionReason = status === 'rejected' ? rejectionReason.trim() : '';
    await profile.save();

    const message =
      status === 'verified'
        ? 'Your provider profile has been verified! You can now publish services and accept jobs.'
        : `Your provider verification was rejected: ${profile.rejectionReason}`;

    await emitUserNotification({
      userId: profile.user._id,
      message,
    });

    emitGlobalEvent('provider_verification_updated', {
      providerId: profile.user._id,
      profileId: profile._id,
      verificationStatus: profile.verificationStatus,
      rejectionReason: profile.rejectionReason,
    });

    res.json({
      message: `Provider ${status} successfully`,
      profile,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update provider verification', error: error.message });
  }
};

const getAdminBookings = async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    let bookings = await Booking.find(query)
      .populate('customer', 'name email')
      .populate('provider', 'name email')
      .populate('service', 'title category price')
      .sort({ createdAt: -1 });

    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      bookings = bookings.filter((b) => {
        return (
          b.trackingNumber?.toLowerCase().includes(term) ||
          b.area?.toLowerCase().includes(term) ||
          b.customer?.name?.toLowerCase().includes(term) ||
          b.provider?.name?.toLowerCase().includes(term) ||
          b.service?.title?.toLowerCase().includes(term)
        );
      });
    }

    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bookings', error: error.message });
  }
};

const getAdminOverview = async (req, res) => {
  try {
    const [totalUsers, totalProviders, pendingVerifications, totalBookings, completedBookings] =
      await Promise.all([
        User.countDocuments(),
        ProviderProfile.countDocuments(),
        ProviderProfile.countDocuments({ verificationStatus: 'pending' }),
        Booking.countDocuments(),
        Booking.countDocuments({ status: 'Completed' }),
      ]);

    res.json({
      stats: {
        totalUsers,
        totalProviders,
        pendingVerifications,
        totalBookings,
        completedBookings,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load admin overview', error: error.message });
  }
};

module.exports = {
  getAdminProviders,
  verifyProvider,
  getAdminBookings,
  getAdminOverview,
};