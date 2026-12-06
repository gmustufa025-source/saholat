const express = require('express');
const router = express.Router();
const {
  getAdminProviders,
  verifyProvider,
  getAdminBookings,
  getAdminOverview,
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.use(protect, authorizeRoles('admin'));

router.get('/overview', getAdminOverview);
router.get('/providers', getAdminProviders);
router.patch('/providers/:id/verify', verifyProvider);
router.get('/bookings', getAdminBookings);

module.exports = router;