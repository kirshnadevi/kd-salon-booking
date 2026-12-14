const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    clientName: { type: String, required: true },
    clientPhone: { type: String, required: true },
    clientEmail: { type: String },
    service: { type: String, required: true },
    packageType: { type: String, default: 'None' },
    slot: { type: mongoose.Schema.Types.ObjectId, ref: 'Slot', required: true },
    status: { type: String, enum: ['booked', 'cancelled', 'completed'], default: 'booked' },
    notes: { type: String, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Appointment', appointmentSchema);