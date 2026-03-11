const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const Student = require('../models/Student');
const { protect } = require('../middleware/auth');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { fullName, email, password, department, semester } = req.body;

    if (!fullName || !email || !password)
      return res.status(400).json({ success: false, message: 'Please fill all required fields' });

    if (await Student.findOne({ email }))
      return res.status(400).json({ success: false, message: 'Email already registered' });

    const student = await Student.create({ fullName, email, password, department, semester });
    const token   = generateToken(student._id);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      student: {
        id: student._id, fullName: student.fullName,
        email: student.email, studentId: student.studentId,
        department: student.department, semester: student.semester,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Please provide email and password' });

    const student = await Student.findOne({ email });
    if (!student || !(await student.matchPassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password' });

    const token = generateToken(student._id);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      student: {
        id: student._id, fullName: student.fullName,
        email: student.email, studentId: student.studentId,
        department: student.department, semester: student.semester,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  try {
    const student = await Student.findById(req.student._id).populate('enrolledCourses');
    res.json({ success: true, student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;