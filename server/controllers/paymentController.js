const crypto = require('crypto');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const User = require('../models/User');
const { emitUserNotification, emitGlobalEvent } = require('../sockets/socketHandler');

const payWithWallet = async (req, res) => {
  try {
    const { bookingId } = req.body;
    const idempotencyKey =
      req.headers['x-idempotency-key'] || req.body.idempotencyKey;

    if (!bookingId) {
      return res.status(400).json({ message: 'bookingId is required' });
    }

    if (!idempotencyKey) {
      return res.status(400).json({ message: 'Idempotency key is required' });
    }

    const existingPayment = await Payment.findOne({ idempotencyKey }).populate({
      path: 'booking',
      populate: [
        { path: 'service', select: 'title category price' },
        { path: 'provider', select: 'name email' },
        { path: 'customer', select: 'name email walletBalance' },
      ],
    });

    if (existingPayment) {
      const currentUser = await User.findById(req.user._id).select('walletBalance');
      return res.status(200).json({
        message: 'Payment already processed (idempotent replay)',
        payment: existingPayment,
        walletBalance: currentUser ? currentUser.walletBalance : req.user.walletBalance,
        idempotentReplay: true,
      });
    }

    const booking = await Booking.findById(bookingId)
      .populate('service', 'title category price')
      .populate('provider', 'name email');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (String(booking.customer) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to pay for this booking' });
    }

    if (booking.paymentStatus === 'paid') {
      const alreadyPaid = await Payment.findOne({ booking: booking._id });
      const currentUser = await User.findById(req.user._id).select('walletBalance');
      return res.status(200).json({
        message: 'Booking is already paid',
        payment: alreadyPaid,
        walletBalance: currentUser ? currentUser.walletBalance : req.user.walletBalance,
      });
    }

    const customer = await User.findById(req.user._id);
    if (!customer || customer.walletBalance < booking.amount) {
      return res.status(400).json({
        message: `Insufficient wallet balance. Required: PKR ${booking.amount}, Available: PKR ${
          customer ? customer.walletBalance : 0
        }`,
      });
    }

    customer.walletBalance = Number((customer.walletBalance - booking.amount).toFixed(2));
    await customer.save();

    booking.paymentStatus = 'paid';
    await booking.save();

    const receiptNumber = `RCP-${Date.now().toString().slice(-6)}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const payment = await Payment.create({
      idempotencyKey,
      booking: booking._id,
      customer: customer._id,
      amount: booking.amount,
      receiptNumber,
      status: 'completed',
    });

    const populatedPayment = await Payment.findById(payment._id).populate({
      path: 'booking',
      populate: [
        { path: 'service', select: 'title category price' },
        { path: 'provider', select: 'name email' },
        { path: 'customer', select: 'name email walletBalance' },
      ],
    });

    await emitUserNotification({
      userId: customer._id,
      message: `Wallet payment of PKR ${booking.amount} successful for ${booking.trackingNumber} (Receipt: ${receiptNumber})`,
      bookingId: booking._id,
    });

    if (booking.provider) {
      await emitUserNotification({
        userId: booking.provider._id,
        message: `Customer paid PKR ${booking.amount} via wallet for booking ${booking.trackingNumber}`,
        bookingId: booking._id,
      });
    }

    emitGlobalEvent('payment_completed', {
      bookingId: booking._id,
      trackingNumber: booking.trackingNumber,
      receiptNumber,
    });

    res.status(201).json({
      message: 'Wallet payment successful',
      payment: populatedPayment,
      walletBalance: customer.walletBalance,
    });
  } catch (error) {
    if (error.code === 11000) {
      const existing = await Payment.findOne({
        idempotencyKey: req.headers['x-idempotency-key'] || req.body.idempotencyKey,
      });
      if (existing) {
        const currentUser = await User.findById(req.user._id).select('walletBalance');
        return res.status(200).json({
          message: 'Payment already processed',
          payment: existing,
          walletBalance: currentUser ? currentUser.walletBalance : req.user.walletBalance,
        });
      }
    }
    res.status(500).json({ message: 'Wallet payment failed', error: error.message });
  }
};

const getPaymentByBookingId = async (req, res) => {
  try {
    const payment = await Payment.findOne({ booking: req.params.bookingId }).populate({
      path: 'booking',
      populate: [
        { path: 'service', select: 'title category price description' },
        { path: 'provider', select: 'name email' },
        { path: 'customer', select: 'name email walletBalance' },
      ],
    });

    if (!payment) {
      return res.status(404).json({ message: 'Receipt not found for this booking' });
    }

    const isCustomer =
      payment.booking &&
      payment.booking.customer &&
      String(payment.booking.customer._id) === String(req.user._id);
    const isProvider =
      payment.booking &&
      payment.booking.provider &&
      String(payment.booking.provider._id) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isProvider && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to view this receipt' });
    }

    res.json({ payment });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load receipt', error: error.message });
  }
};

module.exports = { payWithWallet, getPaymentByBookingId };