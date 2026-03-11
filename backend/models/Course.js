const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  courseCode:   { type: String, required: true, unique: true, uppercase: true, trim: true },
  title:        { type: String, required: true, trim: true },
  description:  { type: String, trim: true },
  instructor:   { type: String, required: true, trim: true },
  credits:      { type: Number, required: true, min: 1, max: 6 },
  department:   { type: String, required: true },
  semester:     { type: Number, min: 1, max: 8 },
  maxStudents:  { type: Number, default: 40 },
  enrolledCount:{ type: Number, default: 0 },
  schedule: {
    days: [String],
    time: String,
    room: String,
  },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

courseSchema.virtual('availableSeats').get(function () {
  return this.maxStudents - this.enrolledCount;
});

courseSchema.virtual('isFull').get(function () {
  return this.enrolledCount >= this.maxStudents;
});

courseSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Course', courseSchema);