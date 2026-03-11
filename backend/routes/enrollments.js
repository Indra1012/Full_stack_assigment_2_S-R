const express    = require('express');
const router     = express.Router();
const Enrollment = require('../models/Enrollment');
const Course     = require('../models/Course');
const Student    = require('../models/Student');
const { protect } = require('../middleware/auth');

// GET /api/enrollments/my
router.get('/my', protect, async (req, res) => {
  try {
    const enrollments = await Enrollment.find({
      student: req.student._id,
      status: 'active',
    }).populate('course');
    res.json({ success: true, count: enrollments.length, enrollments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/enrollments  ← enroll in a course
router.post('/', protect, async (req, res) => {
  try {
    const { courseId } = req.body;
    if (!courseId)
      return res.status(400).json({ success: false, message: 'Course ID is required' });

    const course = await Course.findById(courseId);
    if (!course)
      return res.status(404).json({ success: false, message: 'Course not found' });
    if (!course.isActive)
      return res.status(400).json({ success: false, message: 'Course is not available' });
    if (course.enrolledCount >= course.maxStudents)
      return res.status(400).json({ success: false, message: 'Course is full' });

    if (await Enrollment.findOne({ student: req.student._id, course: courseId }))
      return res.status(400).json({ success: false, message: 'Already enrolled in this course' });

    const enrollment = await Enrollment.create({ student: req.student._id, course: courseId });

    await Course.findByIdAndUpdate(courseId, { $inc: { enrolledCount: 1 } });
    await Student.findByIdAndUpdate(req.student._id, { $addToSet: { enrolledCourses: courseId } });

    await enrollment.populate('course');

    res.status(201).json({
      success: true,
      message: `Successfully enrolled in ${course.title}`,
      enrollment,
    });
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ success: false, message: 'Already enrolled in this course' });
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/enrollments/:courseId  ← drop a course
router.delete('/:courseId', protect, async (req, res) => {
  try {
    const enrollment = await Enrollment.findOneAndUpdate(
      { student: req.student._id, course: req.params.courseId, status: 'active' },
      { status: 'dropped' },
      { new: true }
    );
    if (!enrollment)
      return res.status(404).json({ success: false, message: 'Enrollment not found' });

    await Course.findByIdAndUpdate(req.params.courseId, { $inc: { enrolledCount: -1 } });
    await Student.findByIdAndUpdate(req.student._id, { $pull: { enrolledCourses: req.params.courseId } });

    res.json({ success: true, message: 'Course dropped successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;