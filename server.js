const path = require('path');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const connectDB = require('./config/db');
const User = require('./models/User');
const Slot = require('./models/Slot');

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

let seeded = false;
const seedData = async () => {
  if (seeded) return;
  try {
    const adminExists = await User.findOne({ email: 'admin@kdsalon.com' });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await User.create({
        name: 'KD Salon Admin',
        email: 'admin@kdsalon.com',
        password: hashedPassword,
        role: 'admin'
      });
    }

    const slotCount = await Slot.countDocuments();
    if (slotCount === 0) {
      const today = new Date().toISOString().split('T')[0];
      const hours = [
        ['09:00', '10:00'], ['10:00', '11:00'], ['11:00', '12:00'],
        ['14:00', '15:00'], ['15:00', '16:00'], ['16:00', '17:00']
      ];
      for (const [startTime, endTime] of hours) {
        await Slot.create({ date: today, startTime, endTime });
      }
    }
    seeded = true;
  } catch (err) {
    console.error('Seed Error:', err.message);
  }
};

// API requests se pehle DB connect ensure karein
app.use('/api', async (req, res, next) => {
  await connectDB();
  await seedData();
  next();
});

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/slots', require('./routes/slotRoutes'));
app.use('/api/appointments', require('./routes/appointmentRoutes'));
app.use('/api/testimonials', require('./routes/testimonialRoutes'));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'salon.html'));
});

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDB().then(async () => {
    await seedData();
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  });
}

module.exports = app;