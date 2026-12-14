const express = require('express');
const router = express.Router();
const {
  getSlotsByDate,
  createSlot,
  generateDaySlots,
  deleteSlot
} = require('../controllers/slotController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', getSlotsByDate);
router.post('/', protect, adminOnly, createSlot);
router.post('/generate', protect, adminOnly, generateDaySlots);
router.delete('/:id', protect, adminOnly, deleteSlot);

module.exports = router;