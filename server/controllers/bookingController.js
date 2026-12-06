const Booking = require('../models/Booking');
const Service = require('../models/Service');
const User = require('../models/User');
const { emitUserNotification, emitGlobalEvent } = require('../sockets/socketHandler');

const ALLOWED_TRANSITIONS = {
  Requested: ['Accepted', 'Cancelled'],
  Accepted: ['On the way', 'Cancelled'],
  'On the way': ['In Progress', 'Cancelled'],
  'In Progress': ['Completed', 'Cancelled'],
  Completed: [],
  Cancelled: [],
};

const generateTrackingNumber = async () => {
  const year = new Date().getFullYear();
  const prefix = `SH-${year}-`;

  const latestBooking = await Booking.findOne({
    trackingNumber: { $regex: `^${prefix}` },
  })
    .sort({ createdAt: -1 })
    .select('trackingNumber');

  let nextSeq = 1;
  if (latestBooking && latestBooking.trackingNumber) {
    const parts = latestBooking.trackingNumber.split('-');
    const lastNum = parseInt(parts[2], 10);
    if (!Number.isNaN(lastNum)) {
      nextSeq = lastNum + 1;
    }
  }

  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
};

const createBooking = async (req, res) => {
  try {
    const { serviceId, area, address, scheduledDate } = req.body;

    if (!serviceId || !area || !address || !scheduledDate) {
      return res
        .status(400)
        .json({ message: 'Service, area, address, and scheduled date are required' });
    }

    const service = await Service.findById(serviceId).populate('provider', 'name email');
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const parsedDate = new Date(scheduledDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ message: 'Invalid scheduled date' });
    }

    const trackingNumber = await generateTrackingNumber();
    const initialStatus = 'Requested';

    const booking = await Booking.create({
      trackingNumber,
      customer: req.user._id,
      provider: service.provider ? service.provider._id : null,
      service: service._id,
      area: area.trim(),
      address: address.trim(),
      scheduledDate: parsedDate,
      amount: service.price,
      status: initialStatus,
      statusHistory: [
        {
          status: initialStatus,
          updatedBy: req.user._id,
          note: 'Booking requested by customer',
          changedAt: new Date(),
        },
      ],
      paymentStatus: 'unpaid',
    });

    const populatedBooking = await Booking.findById(booking._id)
      .populate('customer', 'name email walletBalance')
      .populate('provider', 'name email')
      .populate('service', 'title category price');

    if (service.provider) {
      await emitUserNotification({
        userId: service.provider._id,
        message: `New booking ${trackingNumber} for "${service.title}" in ${area.trim()}`,
        bookingId: booking._id,
      });
    }

    emitGlobalEvent('booking_updated', { booking: populatedBooking });

    res.status(201).json({
      message: 'Booking created successfully',
      booking: populatedBooking,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create booking', error: error.message });
  }
};

const getBookings = async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = {};

    if (req.user.role === 'customer') {
      query.customer = req.user._id;
    } else if (req.user.role === 'provider') {
      query.$or = [{ provider: req.user._id }, { provider: null }];
    }

    if (status && status !== 'All') {
      query.status = status;
    }

    let bookings = await Booking.find(query)
      .populate('customer', 'name email walletBalance')
      .populate('provider', 'name email')
      .populate('service', 'title category price')
      .populate('statusHistory.updatedBy', 'name role')
      .sort({ createdAt: -1 });

    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      bookings = bookings.filter((b) => {
        const trackingMatch = b.trackingNumber?.toLowerCase().includes(term);
        const areaMatch = b.area?.toLowerCase().includes(term);
        const serviceMatch = b.service?.title?.toLowerCase().includes(term);
        const customerMatch = b.customer?.name?.toLowerCase().includes(term);
        const providerMatch = b.provider?.name?.toLowerCase().includes(term);
        return trackingMatch || areaMatch || serviceMatch || customerMatch || providerMatch;
      });
    }

    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load bookings', error: error.message });
  }
};

const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name email walletBalance')
      .populate('provider', 'name email')
      .populate('service', 'title category price description')
      .populate('statusHistory.updatedBy', 'name role');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const isCustomer = String(booking.customer._id) === String(req.user._id);
    const isProvider = booking.provider && String(booking.provider._id) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isProvider && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to view this booking' });
    }

    res.json({ booking });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch booking details', error: error.message });
  }
};

const updateBookingStatus = async (req, res) => {
  try {
    const { status, note } = req.body;
    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name email')
      .populate('provider', 'name email')
      .populate('service', 'title');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const allowedNext = ALLOWED_TRANSITIONS[booking.status] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        message: `Cannot change status from "${booking.status}" to "${status}"`,
      });
    }

    const isCustomer = String(booking.customer._id) === String(req.user._id);
    const isProvider = booking.provider && String(booking.provider._id) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (status === 'Cancelled') {
      if (!isCustomer && !isProvider && !isAdmin) {
        return res.status(403).json({ message: 'Not authorized to cancel this booking' });
      }
      if (booking.status === 'Completed') {
        return res.status(400).json({ message: 'Completed booking cannot be cancelled' });
      }
    } else {
      if (req.user.role === 'provider') {
        if (!booking.provider && status === 'Accepted') {
          booking.provider = req.user._id;
        } else if (!isProvider) {
          return res.status(403).json({ message: 'Not assigned to this booking' });
        }
      } else if (!isAdmin) {
        return res
          .status(403)
          .json({ message: 'Only assigned provider or admin can advance booking status' });
      }
    }

    booking.status = status;
    booking.statusHistory.push({
      status,
      updatedBy: req.user._id,
      note: note ? note.trim() : `Status updated to ${status} by ${req.user.name}`,
      changedAt: new Date(),
    });

    await booking.save();

    const updatedBooking = await Booking.findById(booking._id)
      .populate('customer', 'name email walletBalance')
      .populate('provider', 'name email')
      .populate('service', 'title category price')
      .populate('statusHistory.updatedBy', 'name role');

    await emitUserNotification({
      userId: booking.customer._id,
      message: `Booking ${booking.trackingNumber} is now "${status}"`,
      bookingId: booking._id,
    });

    if (booking.provider) {
      await emitUserNotification({
        userId: booking.provider._id,
        message: `Booking ${booking.trackingNumber} updated to "${status}"`,
        bookingId: booking._id,
      });
    }

    emitGlobalEvent('booking_updated', { booking: updatedBooking });

    res.json({
      message: `Booking status updated to ${status}`,
      booking: updatedBooking,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update booking status', error: error.message });
  }
};

module.exports = {
  createBooking,
  getBookings,
  getBookingById,
  updateBookingStatus,
};