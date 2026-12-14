const express = require('express');
const router = express.Router();
const Testimonial = require('../models/Testimonial');

router.get('/', async (req, res) => {
  try {
    const reviews = await Testimonial.find().sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, rating, message, image } = req.body;
    if (!name || !message) {
      return res.status(400).json({ message: 'Name aur review message zaroori hain' });
    }
    const review = await Testimonial.create({
      name,
      rating: Number(rating) || 5,
      message,
      image: image || 'images.jpg'
    });
    res.status(201).json(review);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;