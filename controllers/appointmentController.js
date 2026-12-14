const Appointment = require('../models/Appointment');
const Slot = require('../models/Slot');

// Public: Atomic booking (avoid double-booking)
exports.bookAppointment = async (req, res) => {
  try {
    const { clientName, clientPhone, clientEmail, service, packageType, slotId, notes } = req.body;
    if (!clientName || !clientPhone || !service || !slotId) {
      return res.status(400).json({ message: 'Name, phone, service aur time slot zaroori hain' });
    }

    const slot = await Slot.findOneAndUpdate(
      { _id: slotId, isBooked: false },
      { isBooked: true },
      { new: true }
    );
    if (!slot) {
      return res.status(400).json({ message: 'Sorry! Yeh slot already book ho chuka hai.' });
    }

    const appointment = await Appointment.create({
      clientName,
      clientPhone,
      clientEmail,
      service,
      packageType: packageType || 'None',
      slot: slot._id,
      notes: notes || ''
    });

    const populated = await appointment.populate('slot');
    res.status(201).json({ message: 'Appointment booked!', appointment: populated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Public: Check Booking
exports.getBookingsByPhone = async (req, res) => {
  try {
    const { phone } = req.query;
    if (!phone) return res.status(400).json({ message: 'Phone number likhein' });
    const list = await Appointment.find({ clientPhone: phone.trim() })
      .populate('slot')
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Public: Cancell Booking (Slot Free)
exports.cancelByClient = async (req, res) => {
  try {
    const { clientPhone } = req.body;
    const appointment = await Appointment.findOne({ _id: req.params.id, clientPhone });
    if (!appointment) return res.status(404).json({ message: 'Booking nahi mili' });
    if (appointment.status === 'cancelled') {
      return res.status(400).json({ message: 'Already cancelled' });
    }
    appointment.status = 'cancelled';
    await appointment.save();
    await Slot.findByIdAndUpdate(appointment.slot, { isBooked: false });
    res.json({ message: 'Booking cancelled & slot freed!' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Admin: Dashboard stats + all appointments
exports.getAdminStats = async (req, res) => {
  try {
    const [total, booked, completed, cancelled, availableSlots] = await Promise.all([
      Appointment.countDocuments(),
      Appointment.countDocuments({ status: 'booked' }),
      Appointment.countDocuments({ status: 'completed' }),
      Appointment.countDocuments({ status: 'cancelled' }),
      Slot.countDocuments({ isBooked: false })
    ]);
    res.json({ total, booked, completed, cancelled, availableSlots });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAllAppointments = async (req, res) => {
  try {
    const list = await Appointment.find().populate('slot').sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['booked', 'cancelled', 'completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

    appointment.status = status;
    await appointment.save();
    if (status === 'cancelled') {
      await Slot.findByIdAndUpdate(appointment.slot, { isBooked: false });
    }
    res.json({ message: `Marked as ${status}`, appointment });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};