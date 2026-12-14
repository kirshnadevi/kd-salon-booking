const mongoose = require('mongoose');

const testimonialSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5, default: 5 },
    message: { type: String, required: true, trim: true },
    image: { type: String, default: 'images.jpg' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Testimonial', testimonialSchema);