const nodemailer = require('nodemailer');
const Appointment = require('../models/Appointment');
const Slot = require('../models/Slot');

const sendConfirmationEmail = async (toEmail, appointment) => {
  if (!toEmail || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });

  const pkgText = appointment.packageType !== 'None' ? ` (${appointment.packageType} Package)` : '';

  await transporter.sendMail({
    from: `"KD Salon" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: 'KD Salon - Appointment Confirmed!',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:20px;border:1px solid #ead8ce;border-radius:12px;background:#fffdfb;">
        <h2 style="color:#75492b;margin-top:0;">KD Salon - Booking Confirmed</h2>
        <p>Hi <b>${appointment.clientName}</b>,</p>
        <p>Your appointment has been successfully booked!</p>
        <div style="background:#f7e6df;padding:12px;border-radius:8px;margin:15px 0;">
          <p style="margin:4px 0;"><b>Service:</b> ${appointment.service}${pkgText}</p>
          <p style="margin:4px 0;"><b>Date:</b> ${appointment.slot.date}</p>
          <p style="margin:4px 0;"><b>Time:</b> ${appointment.slot.startTime} - ${appointment.slot.endTime}</p>
          <p style="margin:4px 0;"><b>Phone:</b> ${appointment.clientPhone}</p>
        </div>
        <p style="font-size:13px;color:#555;">We look forward to seeing you at KD Salon, Karachi!</p>
      </div>
    `
  });
};

exports.bookAppointment = async (req, res) => {
  try {
    const { clientName, clientPhone, clientEmail, service, packageType, slotId, notes } = req.body;
    if (!clientName || !clientPhone || !service || !slotId) {
      return res.status(400).json({ message: 'Name, phone, service, and time slot are required' });
    }

    const slot = await Slot.findOneAndUpdate(
      { _id: slotId, isBooked: false },
      { isBooked: true },
      { new: true }
    );
    if (!slot) {
      return res.status(400).json({ message: 'Sorry, this time slot is already booked or unavailable.' });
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

    try {
      await sendConfirmationEmail(clientEmail, populated);
    } catch (mailErr) {
      console.error('Email send error:', mailErr.message);
    }

    res.status(201).json({ message: 'Appointment booked successfully!', appointment: populated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getBookingsByPhone = async (req, res) => {
  try {
    const { phone } = req.query;
    if (!phone) return res.status(400).json({ message: 'Phone number is required' });
    const list = await Appointment.find({ clientPhone: phone.trim() })
      .populate('slot')
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.cancelByClient = async (req, res) => {
  try {
    const { clientPhone } = req.body;
    const appointment = await Appointment.findOne({ _id: req.params.id, clientPhone });
    if (!appointment) return res.status(404).json({ message: 'Booking not found' });
    if (appointment.status === 'cancelled') {
      return res.status(400).json({ message: 'Booking is already cancelled' });
    }
    appointment.status = 'cancelled';
    await appointment.save();
    await Slot.findByIdAndUpdate(appointment.slot, { isBooked: false });
    res.json({ message: 'Booking cancelled and slot is now available!' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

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