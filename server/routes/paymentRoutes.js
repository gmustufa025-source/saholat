const express = require('express');
const router = express.Router();
const {
  payWithWallet,
  getPaymentByBookingId,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

router.post('/wallet', protect, payWithWallet);
router.get('/booking/:bookingId', protect, getPaymentByBookingId);

module.exports = router;