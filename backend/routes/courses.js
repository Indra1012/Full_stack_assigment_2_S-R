const express = require('express');
const router  = express.Router();
const Course  = require('../models/Course');
const { protect } = require('../middleware/auth');

// GET /api/courses
router.get('/', protect, async (req, res) => {
  try {
    const { department, semester, search } = req.query;
    let query = { isActive: true };

    if (department) query.department = department;
    if (semester)   query.semester   = parseInt(semester);
    if (search) {
      query.$or = [
        { title:      { $regex: search, $options: 'i' } },
        { courseCode: { $regex: search, $options: 'i' } },
        { instructor: { $regex: search, $options: 'i' } },
      ];
    }

    const courses = await Course.find(query).sort({ department: 1, courseCode: 1 });
    res.json({ success: true, count: courses.length, courses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/courses/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    res.json({ success: true, course });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/courses
router.post('/', protect, async (req, res) => {
  try {
    const course = await Course.create(req.body);
    res.status(201).json({ success: true, message: 'Course created', course });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/courses/seed/all  ← seed 10 sample courses
router.post('/seed/all', async (req, res) => {
  try {
    await Course.deleteMany({});
    await Course.insertMany([
      { courseCode: 'CS101',   title: 'Introduction to Programming',    description: 'Fundamentals of programming using Python',          instructor: 'Dr. Priya Sharma',   credits: 4, department: 'Computer Science', semester: 1, schedule: { days: ['Mon','Wed'],         time: '9:00 AM - 10:30 AM',   room: 'Lab 101'  }, maxStudents: 35 },
      { courseCode: 'CS201',   title: 'Data Structures & Algorithms',   description: 'Study of data structures and algorithm design',     instructor: 'Prof. Rahul Mehta',  credits: 4, department: 'Computer Science', semester: 3, schedule: { days: ['Tue','Thu'],         time: '11:00 AM - 12:30 PM',  room: 'Room 205' }, maxStudents: 40 },
      { courseCode: 'CS301',   title: 'Database Management Systems',    description: 'Relational databases, SQL, and NoSQL systems',      instructor: 'Dr. Anjali Patel',   credits: 3, department: 'Computer Science', semester: 5, schedule: { days: ['Mon','Wed','Fri'],   time: '2:00 PM - 3:00 PM',    room: 'Lab 202'  }, maxStudents: 30 },
      { courseCode: 'CS401',   title: 'Web Development',                description: 'Full-stack web development with MERN stack',        instructor: 'Prof. Vikram Singh', credits: 4, department: 'Computer Science', semester: 5, schedule: { days: ['Tue','Thu'],         time: '3:00 PM - 4:30 PM',    room: 'Lab 303'  }, maxStudents: 25 },
      { courseCode: 'CS501',   title: 'Machine Learning',               description: 'Introduction to ML algorithms and applications',    instructor: 'Dr. Suresh Kumar',   credits: 4, department: 'Computer Science', semester: 7, schedule: { days: ['Mon','Wed'],         time: '10:00 AM - 11:30 AM',  room: 'Room 401' }, maxStudents: 30 },
      { courseCode: 'MATH101', title: 'Calculus I',                     description: 'Differential and integral calculus',                instructor: 'Prof. Neha Gupta',   credits: 4, department: 'Mathematics',      semester: 1, schedule: { days: ['Mon','Tue','Thu'],   time: '8:00 AM - 9:00 AM',    room: 'Room 102' }, maxStudents: 50 },
      { courseCode: 'MATH201', title: 'Linear Algebra',                 description: 'Vectors, matrices, and linear transformations',     instructor: 'Dr. Amit Joshi',     credits: 3, department: 'Mathematics',      semester: 3, schedule: { days: ['Wed','Fri'],         time: '1:00 PM - 2:30 PM',    room: 'Room 103' }, maxStudents: 45 },
      { courseCode: 'PHY101',  title: 'Engineering Physics',            description: 'Mechanics, thermodynamics, and electromagnetism',   instructor: 'Prof. Deepa Nair',   credits: 4, department: 'Physics',          semester: 1, schedule: { days: ['Tue','Thu','Sat'],   time: '10:00 AM - 11:00 AM',  room: 'Lab 001'  }, maxStudents: 40 },
      { courseCode: 'EC101',   title: 'Digital Electronics',            description: 'Logic gates, circuits, and microprocessors',        instructor: 'Dr. Ravi Chandran',  credits: 3, department: 'Electronics',      semester: 3, schedule: { days: ['Mon','Wed'],         time: '3:00 PM - 4:30 PM',    room: 'Lab 105'  }, maxStudents: 35 },
      { courseCode: 'HUM101',  title: 'Communication Skills',           description: 'Professional writing and presentation skills',      instructor: 'Prof. Kavita Rao',   credits: 2, department: 'Humanities',       semester: 1, schedule: { days: ['Fri'],              time: '11:00 AM - 1:00 PM',   room: 'Room 201' }, maxStudents: 60 },
    ]);
    res.json({ success: true, message: '10 sample courses seeded successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;