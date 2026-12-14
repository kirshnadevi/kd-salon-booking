const express = require('express');
const router = express.Router();
const {
  bookAppointment,
  getBookingsByPhone,
  cancelByClient,
  getAdminStats,
  getAllAppointments,
  updateAppointmentStatus
} = require('../controllers/appointmentController');
const { protect, adminOnly } = require('../middleware/auth');

router.post('/book', bookAppointment);
router.get('/my', getBookingsByPhone);
router.patch('/my/:id/cancel', cancelByClient);

// Admin routes
router.get('/stats', protect, adminOnly, getAdminStats);
router.get('/', protect, adminOnly, getAllAppointments);
router.patch('/:id/status', protect, adminOnly, updateAppointmentStatus);

module.exports = router;