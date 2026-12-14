const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema(
  {
    date: { type: String, required: true }, // e.g., "2026-12-10"
    startTime: { type: String, required: true }, // e.g., "10:00"
    endTime: { type: String, required: true }, // e.g., "11:00"
    isBooked: { type: Boolean, default: false }
  },
  { timestamps: true }
);

//  No duplicate slots on Same date and time
slotSchema.index({ date: 1, startTime: 1 }, { unique: true });

module.exports = mongoose.model('Slot', slotSchema);