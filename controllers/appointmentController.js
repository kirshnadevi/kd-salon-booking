const nodemailer = require('nodemailer');
const Appointment = require('../models/Appointment');
const Slot = require('../models/Slot');

const formatTime12 = (time24) => {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mStr} ${ampm}`;
};

const formatDateReadable = (dateStr) => {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d} ${months[parseInt(m, 10) - 1]} ${y}`;
};

const sendConfirmationEmail = async (toEmail, appointment) => {
  const emailUser = process.env.EMAIL_USER && process.env.EMAIL_USER.trim();
  const emailPass = process.env.EMAIL_PASS && process.env.EMAIL_PASS.replace(/\s+/g, '');

  if (!toEmail) return { skipped: 'clientEmail missing' };
  if (!emailUser || !emailPass) {
    return { skipped: `user=${Boolean(emailUser)}, pass=${Boolean(emailPass)}` };
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: emailUser,
      pass: emailPass
    }
  });

  const pkgText = appointment.packageType !== 'None' ? ` (${appointment.packageType} Package)` : '';
  const apptDate = formatDateReadable(appointment.slot.date);
  const apptTime = `${formatTime12(appointment.slot.startTime)} - ${formatTime12(appointment.slot.endTime)}`;
  const bookedOnPKT = new Date(appointment.createdAt).toLocaleString('en-PK', {
    timeZone: 'Asia/Karachi',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });

  await transporter.sendMail({
    from: `"KD Salon" <${emailUser}>`,
    to: toEmail,
    subject: `KD Salon - Appointment Confirmed (${apptDate} at ${formatTime12(appointment.slot.startTime)})`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:20px;border:1px solid #ead8ce;border-radius:12px;background:#fffdfb;">
        <h2 style="color:#75492b;margin-top:0;">KD Salon - Booking Confirmed</h2>
        <p>Hi <b>${appointment.clientName}</b>,</p>
        <p>Your appointment has been successfully booked!</p>
        <div style="background:#f7e6df;padding:12px;border-radius:8px;margin:15px 0;">
          <p style="margin:4px 0;"><b>Service:</b> ${appointment.service}${pkgText}</p>
          <p style="margin:4px 0;"><b>Appointment Date:</b> ${apptDate}</p>
          <p style="margin:4px 0;"><b>Time:</b> ${apptTime}</p>
          <p style="margin:4px 0;"><b>Booked On (PKT):</b> ${bookedOnPKT}</p>
          <p style="margin:4px 0;"><b>Phone:</b> ${appointment.clientPhone}</p>
        </div>
        <p style="font-size:13px;color:#555;">We look forward to seeing you at KD Salon, Karachi!</p>
      </div>
    `
  });

  return { sent: true };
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

    let emailStatus = 'sent';
    try {
      const info = await sendConfirmationEmail(clientEmail, populated);
      if (info && info.skipped) {
        emailStatus = `skipped (${info.skipped})`;
      }
    } catch (mailErr) {
      console.error('Email send error:', mailErr.message);
      emailStatus = `failed (${mailErr.message})`;
    }

    res.status(201).json({
      message: 'Appointment booked successfully!',
      appointment: populated,
      emailStatus
    });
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
