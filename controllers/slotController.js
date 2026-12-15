const Slot = require('../models/Slot');

exports.getSlotsByDate = async (req, res) => {
  try {
    const { date } = req.query;
    const filter = date ? { date } : {};
    let slots = await Slot.find(filter).sort({ date: 1, startTime: 1 });

    // Auto-generate standard salon slots if a date has no slots yet
    if (date && slots.length === 0) {
      const hours = [
        ['09:00', '10:00'], ['10:00', '11:00'], ['11:00', '12:00'], ['12:00', '13:00'],
        ['14:00', '15:00'], ['15:00', '16:00'], ['16:00', '17:00'], ['17:00', '18:00']
      ];
      for (const [startTime, endTime] of hours) {
        try {
          await Slot.create({ date, startTime, endTime });
        } catch (_) {}
      }
      slots = await Slot.find(filter).sort({ date: 1, startTime: 1 });
    }

    res.json(slots);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createSlot = async (req, res) => {
  try {
    const { date, startTime, endTime } = req.body;
    if (!date || !startTime || !endTime) {
      return res.status(400).json({ message: 'Date, start time, and end time are required' });
    }
    const slot = await Slot.create({ date, startTime, endTime });
    res.status(201).json({ message: 'Slot created successfully', slot });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Slot already exists for this date and time' });
    }
    res.status(500).json({ message: err.message });
  }
};

exports.generateDaySlots = async (req, res) => {
  try {
    const { date } = req.body;
    if (!date) return res.status(400).json({ message: 'Date is required' });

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

exports.deleteSlot = async (req, res) => {
  try {
    const slot = await Slot.findById(req.params.id);
    if (!slot) return res.status(404).json({ message: 'Slot not found' });
    if (slot.isBooked) return res.status(400).json({ message: 'Cannot delete a booked slot' });
    await slot.deleteOne();
    res.json({ message: 'Slot deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};