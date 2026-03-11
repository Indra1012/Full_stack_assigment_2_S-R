// ─── CONFIG ──────────────────────────────────────────────────────────────────
const API_BASE = 'http://localhost:5000/api';

// ─── STATE ───────────────────────────────────────────────────────────────────
let state = {
  token: localStorage.getItem('token') || null,
  student: JSON.parse(localStorage.getItem('student') || 'null'),
  courses: [],
  enrollments: [],
  enrolledCourseIds: new Set(),
};

// ─── API HELPER ───────────────────────────────────────────────────────────────
async function api(endpoint, method = 'GET', body = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers['Authorization'] = `Bearer ${state.token}`;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${API_BASE}${endpoint}`, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

// ─── TOAST ───────────────────────────────────────────────────────────────────
function showToast(msg, type = 'info') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span class="toast-msg">${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ─── LOADER ───────────────────────────────────────────────────────────────────
function showLoader() { document.getElementById('loader').classList.remove('hidden'); }
function hideLoader() { document.getElementById('loader').classList.add('hidden'); }

// ─── NAVIGATION ───────────────────────────────────────────────────────────────
function navigate(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  const page = document.getElementById(pageId);
  if (page) page.classList.add('active');
  const navLink = document.querySelector(`[data-page="${pageId}"]`);
  if (navLink) navLink.classList.add('active');

  if (pageId === 'page-dashboard') loadDashboard();
  if (pageId === 'page-courses') loadCourses();
  if (pageId === 'page-my-courses') loadEnrollments();
  if (pageId === 'page-profile') loadProfile();
}

// ─── AUTH STATE ───────────────────────────────────────────────────────────────
function updateNavAuth() {
  const guestNav = document.getElementById('nav-guest');
  const studentNav = document.getElementById('nav-student');
  const studentBadge = document.getElementById('student-badge');

  if (state.student) {
    guestNav.classList.add('hidden');
    studentNav.classList.remove('hidden');
    const initials = state.student.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    studentBadge.innerHTML = `
      <div class="avatar">${initials}</div>
      <div>
        <div class="name">${state.student.fullName.split(' ')[0]}</div>
        <div class="id">${state.student.studentId || 'Student'}</div>
      </div>
    `;
  } else {
    guestNav.classList.remove('hidden');
    studentNav.classList.add('hidden');
  }
}

function saveAuth(token, student) {
  state.token = token;
  state.student = student;
  localStorage.setItem('token', token);
  localStorage.setItem('student', JSON.stringify(student));
  updateNavAuth();
}

function clearAuth() {
  state.token = null;
  state.student = null;
  state.enrolledCourseIds = new Set();
  localStorage.removeItem('token');
  localStorage.removeItem('student');
  updateNavAuth();
}

// ─── FORM VALIDATION ──────────────────────────────────────────────────────────
function validateField(input) {
  const value = input.value.trim();
  const error = input.nextElementSibling;
  let msg = '';

  if (input.required && !value) {
    msg = 'This field is required.';
  } else if (input.type === 'email' && value && !/^\S+@\S+\.\S+$/.test(value)) {
    msg = 'Enter a valid email address.';
  } else if (input.type === 'password' && value && value.length < 6) {
    msg = 'Password must be at least 6 characters.';
  } else if (input.id === 'confirm-password') {
    const pw = document.getElementById('reg-password').value;
    if (value !== pw) msg = 'Passwords do not match.';
  }

  input.classList.toggle('error', !!msg);
  input.classList.toggle('success', !msg && !!value);
  if (error && error.classList.contains('field-error')) {
    error.textContent = msg;
    error.classList.toggle('show', !!msg);
  }
  return !msg;
}

// ─── REGISTER ────────────────────────────────────────────────────────────────
document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fields = e.target.querySelectorAll('input, select');
  let valid = true;
  fields.forEach(f => { if (!validateField(f)) valid = false; });
  if (!valid) return;

  const pw = document.getElementById('reg-password').value;
  const cpw = document.getElementById('confirm-password').value;
  if (pw !== cpw) { showToast('Passwords do not match', 'error'); return; }

  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true;
  btn.textContent = 'Creating account...';

  try {
    const { token, student, message } = await api('/auth/register', 'POST', {
      fullName: document.getElementById('reg-name').value.trim(),
      email: document.getElementById('reg-email').value.trim(),
      password: pw,
      department: document.getElementById('reg-dept').value,
      semester: parseInt(document.getElementById('reg-sem').value) || undefined,
    });
    saveAuth(token, student);
    showToast(message || 'Welcome! Account created successfully 🎉', 'success');
    navigate('page-dashboard');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Create Account';
  }
});

// ─── LOGIN ────────────────────────────────────────────────────────────────────
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fields = e.target.querySelectorAll('input');
  let valid = true;
  fields.forEach(f => { if (!validateField(f)) valid = false; });
  if (!valid) return;

  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true;
  btn.textContent = 'Signing in...';

  try {
    const { token, student, message } = await api('/auth/login', 'POST', {
      email: document.getElementById('login-email').value.trim(),
      password: document.getElementById('login-password').value,
    });
    saveAuth(token, student);
    showToast(`Welcome back, ${student.fullName.split(' ')[0]}! 👋`, 'success');
    navigate('page-dashboard');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Sign In';
  }
});

// ─── LOGOUT ───────────────────────────────────────────────────────────────────
document.getElementById('btn-logout').addEventListener('click', () => {
  clearAuth();
  showToast('Logged out successfully', 'info');
  navigate('page-login');
});

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
async function loadDashboard() {
  if (!state.student) return navigate('page-login');
  const s = state.student;
  const initials = s.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  document.getElementById('dash-welcome').innerHTML = `Hello, ${s.fullName.split(' ')[0]}! 👋`;
  document.getElementById('dash-subtitle').textContent = `Manage your courses and track your academic progress.`;

  const chips = [];
  if (s.studentId) chips.push(`🪪 ${s.studentId}`);
  if (s.department) chips.push(`🏛️ ${s.department}`);
  if (s.semester) chips.push(`📅 Semester ${s.semester}`);
  document.getElementById('dash-chips').innerHTML = chips.map(c => `<span class="meta-chip">${c}</span>`).join('');

  try {
    const { enrollments } = await api('/enrollments/my');
    state.enrollments = enrollments;
    state.enrolledCourseIds = new Set(enrollments.map(e => e.course._id));

    const totalCredits = enrollments.reduce((sum, e) => sum + (e.course?.credits || 0), 0);
    document.getElementById('stat-enrolled').textContent = enrollments.length;
    document.getElementById('stat-credits').textContent = totalCredits;

    const { courses } = await api('/courses');
    document.getElementById('stat-available').textContent = courses.length;

    // Recent enrollments
    const recentContainer = document.getElementById('recent-enrollments');
    if (enrollments.length === 0) {
      recentContainer.innerHTML = `<div class="empty-state"><span class="empty-icon">📚</span><h3>No courses yet</h3><p>Browse available courses to get started</p></div>`;
    } else {
      recentContainer.innerHTML = `
        <div class="enrollment-table-wrap">
          <table>
            <thead><tr><th>Code</th><th>Course</th><th>Instructor</th><th>Credits</th><th>Schedule</th></tr></thead>
            <tbody>
              ${enrollments.slice(0, 5).map(e => `
                <tr>
                  <td><span class="td-course-code">${e.course.courseCode}</span></td>
                  <td class="td-course-name">${e.course.title}</td>
                  <td>${e.course.instructor}</td>
                  <td><span class="chip chip-blue">${e.course.credits} cr</span></td>
                  <td>${e.course.schedule?.days?.join(', ') || '-'} ${e.course.schedule?.time || ''}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    }
  } catch (err) {
    console.error(err);
  }
}

// ─── COURSES ──────────────────────────────────────────────────────────────────
async function loadCourses() {
  if (!state.student) return navigate('page-login');
  showLoader();
  try {
    const { courses } = await api('/courses');
    state.courses = courses;
    const { enrollments } = await api('/enrollments/my');
    state.enrolledCourseIds = new Set(enrollments.map(e => e.course._id));
    renderCourses(courses);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoader();
  }
}

function renderCourses(courses) {
  const grid = document.getElementById('courses-grid');
  const countEl = document.getElementById('courses-count');
  countEl.textContent = `${courses.length} courses found`;

  if (courses.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><span class="empty-icon">🔍</span><h3>No courses found</h3><p>Try adjusting your search filters</p></div>`;
    return;
  }

  grid.innerHTML = courses.map(c => {
    const isEnrolled = state.enrolledCourseIds.has(c._id);
    const isFull = c.enrolledCount >= c.maxStudents;
    const pct = Math.round((c.enrolledCount / c.maxStudents) * 100);
    const barDanger = pct > 80 ? 'danger' : '';

    return `
      <div class="course-card" data-id="${c._id}">
        <div class="course-card-header">
          <span class="course-code">${c.courseCode}</span>
          <span class="course-dept-badge">${c.department}</span>
          <h3>${c.title}</h3>
        </div>
        <div class="course-card-body">
          <div class="course-info-row"><span class="icon">👨‍🏫</span> ${c.instructor}</div>
          <div class="course-info-row"><span class="icon">🕐</span> ${c.schedule?.days?.join(', ') || 'TBD'} · ${c.schedule?.time || 'TBD'}</div>
          ${c.schedule?.room ? `<div class="course-info-row"><span class="icon">📍</span> ${c.schedule.room}</div>` : ''}
          <p class="course-desc">${c.description || 'No description provided.'}</p>
          <div class="course-meta-chips">
            <span class="chip chip-blue">📚 ${c.credits} credits</span>
            ${c.semester ? `<span class="chip chip-sky">Sem ${c.semester}</span>` : ''}
            ${isEnrolled ? `<span class="chip chip-green">✓ Enrolled</span>` : ''}
            ${isFull && !isEnrolled ? `<span class="chip chip-red">Full</span>` : ''}
          </div>
          <div class="seats-bar">
            <div class="bar-label">
              <span>Seats</span>
              <span>${c.enrolledCount}/${c.maxStudents}</span>
            </div>
            <div class="bar-track"><div class="bar-fill ${barDanger}" style="width:${pct}%"></div></div>
          </div>
        </div>
        <div class="course-card-footer">
          ${isEnrolled
            ? `<button class="btn btn-danger btn-sm btn-full" onclick="dropCourse('${c._id}', '${c.title}')">Drop Course</button>`
            : isFull
              ? `<button class="btn btn-sm btn-full" disabled style="background:#e2e8f0;color:#94a3b8">No Seats Available</button>`
              : `<button class="btn btn-success btn-sm btn-full" onclick="enrollCourse('${c._id}', '${c.title}')">Enroll Now</button>`
          }
        </div>
      </div>`;
  }).join('');
}

// Filter courses
function filterCourses() {
  const search = document.getElementById('search-input').value.toLowerCase();
  const dept = document.getElementById('filter-dept').value;
  const sem = document.getElementById('filter-sem').value;

  const filtered = state.courses.filter(c => {
    const matchSearch = !search ||
      c.title.toLowerCase().includes(search) ||
      c.courseCode.toLowerCase().includes(search) ||
      c.instructor.toLowerCase().includes(search);
    const matchDept = !dept || c.department === dept;
    const matchSem = !sem || String(c.semester) === sem;
    return matchSearch && matchDept && matchSem;
  });

  renderCourses(filtered);
}

document.getElementById('search-input').addEventListener('input', filterCourses);
document.getElementById('filter-dept').addEventListener('change', filterCourses);
document.getElementById('filter-sem').addEventListener('change', filterCourses);

// ─── ENROLL ───────────────────────────────────────────────────────────────────
async function enrollCourse(courseId, title) {
  showLoader();
  try {
    const { message } = await api('/enrollments', 'POST', { courseId });
    state.enrolledCourseIds.add(courseId);
    const course = state.courses.find(c => c._id === courseId);
    if (course) course.enrolledCount++;
    showToast(message || `Enrolled in ${title}!`, 'success');
    renderCourses(state.courses);
    filterCourses();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoader();
  }
}

// ─── DROP COURSE ──────────────────────────────────────────────────────────────
async function dropCourse(courseId, title) {
  const modal = document.getElementById('confirm-modal');
  document.getElementById('confirm-title').textContent = title;
  modal.classList.remove('hidden');

  document.getElementById('confirm-yes').onclick = async () => {
    modal.classList.add('hidden');
    showLoader();
    try {
      await api(`/enrollments/${courseId}`, 'DELETE');
      state.enrolledCourseIds.delete(courseId);
      const course = state.courses.find(c => c._id === courseId);
      if (course) course.enrolledCount--;
      showToast(`Dropped ${title}`, 'info');
      renderCourses(state.courses);
      filterCourses();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      hideLoader();
    }
  };
  document.getElementById('confirm-no').onclick = () => modal.classList.add('hidden');
}

// ─── MY COURSES ───────────────────────────────────────────────────────────────
async function loadEnrollments() {
  if (!state.student) return navigate('page-login');
  showLoader();
  try {
    const { enrollments } = await api('/enrollments/my');
    state.enrollments = enrollments;

    const container = document.getElementById('my-courses-container');
    const countEl = document.getElementById('my-courses-count');
    countEl.textContent = `${enrollments.length} enrolled`;

    if (enrollments.length === 0) {
      container.innerHTML = `<div class="empty-state"><span class="empty-icon">📚</span><h3>You haven't enrolled in any courses yet</h3><p>Visit the Courses page to browse and enroll</p></div>`;
      return;
    }

    container.innerHTML = `
      <div class="enrollment-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Course Name</th>
              <th>Instructor</th>
              <th>Credits</th>
              <th>Schedule</th>
              <th>Room</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${enrollments.map(e => `
              <tr>
                <td><span class="td-course-code">${e.course.courseCode}</span></td>
                <td class="td-course-name">${e.course.title}</td>
                <td>${e.course.instructor}</td>
                <td><span class="chip chip-blue">${e.course.credits} cr</span></td>
                <td>${e.course.schedule?.days?.join(', ') || '-'} ${e.course.schedule?.time || ''}</td>
                <td>${e.course.schedule?.room || '-'}</td>
                <td>
                  <button class="btn btn-danger btn-sm" onclick="dropCourse('${e.course._id}', '${e.course.title}'); navigate('page-my-courses')">Drop</button>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoader();
  }
}

// ─── PROFILE ──────────────────────────────────────────────────────────────────
async function loadProfile() {
  if (!state.student) return navigate('page-login');
  const s = state.student;
  const initials = s.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  document.getElementById('profile-initials').textContent = initials;
  document.getElementById('profile-name').textContent = s.fullName;
  document.getElementById('profile-student-id').textContent = s.studentId || 'N/A';
  document.getElementById('profile-email').textContent = s.email;
  document.getElementById('profile-dept').textContent = s.department || 'Not set';
  document.getElementById('profile-sem').textContent = s.semester ? `Semester ${s.semester}` : 'Not set';
  document.getElementById('profile-courses').textContent = state.enrolledCourseIds.size;
}

// ─── SEED COURSES ─────────────────────────────────────────────────────────────
async function seedCourses() {
  const btn = document.getElementById('btn-seed');
  btn.disabled = true;
  btn.textContent = 'Seeding...';
  try {
    const { message } = await api('/courses/seed/all', 'POST');
    showToast(message, 'success');
    if (document.getElementById('page-courses').classList.contains('active')) {
      loadCourses();
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '🌱 Seed Courses';
  }
}

// ─── LIVE VALIDATION ──────────────────────────────────────────────────────────
document.querySelectorAll('.validate-live').forEach(input => {
  input.addEventListener('blur', () => validateField(input));
  input.addEventListener('input', () => {
    if (input.classList.contains('error')) validateField(input);
  });
});

// ─── INIT ─────────────────────────────────────────────────────────────────────
function init() {
  updateNavAuth();
  if (state.student && state.token) {
    navigate('page-dashboard');
  } else {
    navigate('page-login');
  }
}

init();