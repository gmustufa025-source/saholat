const express = require('express');
const router = express.Router();
const {
  applyForVerification,
  getMyProviderProfile,
} = require('../controllers/providerController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.post(
  '/apply',
  protect,
  authorizeRoles('provider'),
  upload.array('documents', 5),
  applyForVerification
);

router.get('/me', protect, authorizeRoles('provider'), getMyProviderProfile);

module.exports = router;