const Slot = require('../models/Slot');

// Overall slots of dates (For Checking available and booked both pills on frontend)
exports.getSlotsByDate = async (req, res) => {
  try {
    const filter = req.query.date ? { date: req.query.date } : {};
    const slots = await Slot.find(filter).sort({ date: 1, startTime: 1 });
    res.json(slots);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Admin: Add Single slot 
exports.createSlot = async (req, res) => {
  try {
    const { date, startTime, endTime } = req.body;
    if (!date || !startTime || !endTime) {
      return res.status(400).json({ message: 'Date, startTime aur endTime zaroori hain' });
    }
    const slot = await Slot.create({ date, startTime, endTime });
    res.status(201).json({ message: 'Slot created', slot });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Yeh slot already maujood hai' });
    }
    res.status(500).json({ message: err.message });
  }
};

// Admin: Making Slot in a 1 day (09:00 - 18:00) 
exports.generateDaySlots = async (req, res) => {
  try {
    const { date } = req.body;
    if (!date) return res.status(400).json({ message: 'Date zaroori hai' });

    const hours = [
      ['09:00', '10:00'], ['10:00', '11:00'], ['11:00', '12:00'], ['12:00', '13:00'],
      ['14:00', '15:00'], ['15:00', '16:00'], ['16:00', '17:00'], ['17:00', '18:00']
    ];

    let count = 0;
    for (const [startTime, endTime] of hours) {
      try {
        await Slot.create({ date, startTime, endTime });
        count++;
      } catch (_) {}
    }
    res.status(201).json({ message: `${count} slots generated for ${date}` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Admin: Delete Unbooked slot
exports.deleteSlot = async (req, res) => {
  try {
    const slot = await Slot.findById(req.params.id);
    if (!slot) return res.status(404).json({ message: 'Slot not found' });
    if (slot.isBooked) return res.status(400).json({ message: 'Booked slot delete nahi ho sakta' });
    await slot.deleteOne();
    res.json({ message: 'Slot deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};