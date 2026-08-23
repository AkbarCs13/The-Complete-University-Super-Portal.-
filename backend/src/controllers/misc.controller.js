import {
  Department, CalendarEvent, Grade, FeeChallan, User, Course, Assignment, Exam, Student,
} from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { crudFactory, assertSelfOrStaff } from './_helpers.js';

// ==================== Departments ====================
const deptBase = crudFactory(Department, { searchFields: ['name', 'faculty'], defaultSort: { name: 1 } });
export const getAllDepartments = deptBase.getAll;
export const getDepartmentById = deptBase.getById;
export const createDepartment = deptBase.create;
export const updateDepartment = deptBase.update;
export const deleteDepartment = deptBase.remove;

// ==================== Calendar ====================
const calBase = crudFactory(CalendarEvent, { searchFields: ['title'], defaultSort: { date: 1 } });
export const getAllEvents = asyncHandler(async (req, res) => {
  const query = {};
  if (req.user) {
    const audiences = ['all'];
    if (req.user.role === 'student') audiences.push('students');
    else if (['teacher', 'hod'].includes(req.user.role)) audiences.push('teachers');
    else audiences.push('admin', 'teachers', 'students');
    query.audience = { $in: audiences };
  } else {
    query.audience = 'all';
  }
  const events = await CalendarEvent.find(query).sort({ date: 1 });
  res.json({ success: true, data: events });
});
export const getEventById = calBase.getById;
export const createEvent = calBase.create;
export const updateEvent = calBase.update;
export const deleteEvent = calBase.remove;

// ==================== Documents ====================
export const getMyDocuments = asyncHandler(async (req, res) => {
  const [gradeCount, paidChallans] = await Promise.all([
    Grade.countDocuments({ studentId: req.user._id }),
    FeeChallan.find({ studentId: req.user._id, status: 'paid' }).select('_id semester paidAt'),
  ]);

  const documents = [
    { id: 'id-card', name: 'Student ID Card', type: 'ID', status: 'ready', endpoint: '/documents/enrollment-certificate' },
    { id: 'enrollment', name: 'Enrollment Certificate', type: 'Certificate', status: 'ready', endpoint: '/documents/enrollment-certificate' },
    {
      id: 'transcript',
      name: 'Academic Transcript',
      type: 'Transcript',
      status: gradeCount > 0 ? 'ready' : 'processing',
      endpoint: '/documents/transcript',
    },
    ...paidChallans.map((c) => ({
      id: `receipt-${c._id}`,
      name: `Fee Receipt (Semester ${c.semester})`,
      type: 'Receipt',
      status: 'ready',
      endpoint: `/documents/fee-receipt/${c._id}`,
      date: c.paidAt,
    })),
  ];

  res.json({ success: true, data: documents });
});

export const generateMyTranscript = asyncHandler(async (req, res) => {
  const grades = await Grade.find({ studentId: req.user._id }).sort({ semester: 1 });
  const totalCredits = grades.reduce((s, g) => s + g.credits, 0);
  const totalPoints = grades.reduce((s, g) => s + g.gpaPoints * g.credits, 0);
  res.json({
    success: true,
    data: {
      student: { name: req.user.name, email: req.user.email, department: req.user.department },
      grades,
      totalCredits,
      cgpa: totalCredits ? Number((totalPoints / totalCredits).toFixed(2)) : 0,
      issuedAt: new Date().toISOString(),
    },
  });
});

export const getEnrollmentCertificate = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  res.json({
    success: true,
    data: {
      name: req.user.name,
      email: req.user.email,
      department: req.user.department,
      rollNumber: student?.rollNumber || null,
      registrationNumber: student?.registrationNumber || null,
      program: student?.program || null,
      semester: student?.semester || null,
      status: student?.status || 'active',
      issuedAt: new Date().toISOString(),
    },
  });
});

export const getFeeReceipt = asyncHandler(async (req, res) => {
  const challan = await FeeChallan.findById(req.params.challanId);
  if (!challan) throw new ApiError(404, 'Receipt not found');
  assertSelfOrStaff(req, challan.studentId);
  if (challan.status !== 'paid') throw new ApiError(400, 'Receipt available only after payment');
  res.json({ success: true, data: challan });
});

// ==================== Dashboard ====================
export const getDashboardStats = asyncHandler(async (req, res) => {
  const role = req.user.role;
  if (role === 'student') return getStudentDashboard(req, res);
  if (role === 'teacher') return getTeacherDashboard(req, res);
  return getAdminDashboard(req, res);
});

export const getAdminDashboard = asyncHandler(async (req, res) => {
  const [students, teachers, courses, departments, assignments, exams] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: { $in: ['teacher', 'hod'] } }),
    Course.countDocuments(),
    Department.countDocuments(),
    Assignment.countDocuments(),
    Exam.countDocuments(),
  ]);
  res.json({ success: true, data: { students, teachers, courses, departments, assignments, exams } });
});

export const getTeacherDashboard = asyncHandler(async (req, res) => {
  const courses = await Course.find({ instructorId: req.user._id });
  const courseIds = courses.map((c) => c._id);
  const assignments = await Assignment.find({ courseId: { $in: courseIds } });
  const pendingReviews = assignments.reduce(
    (sum, a) => sum + a.submissions.filter((s) => s.status === 'pending').length,
    0
  );
  res.json({
    success: true,
    data: {
      myCourses: courses.length,
      totalStudents: courses.reduce((s, c) => s + c.students, 0),
      assignments: assignments.length,
      pendingReviews,
      courses,
    },
  });
});

export const getStudentDashboard = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  const [grades, challans, assignments] = await Promise.all([
    Grade.find({ studentId: req.user._id }),
    FeeChallan.find({ studentId: req.user._id, status: { $in: ['pending', 'overdue'] } }),
    Assignment.find({ status: 'open' }).select('title dueDate courseName submissions'),
  ]);

  const totalCredits = grades.reduce((s, g) => s + g.credits, 0);
  const totalPoints = grades.reduce((s, g) => s + g.gpaPoints * g.credits, 0);
  const pendingAssignments = assignments.filter(
    (a) => !a.submissions.some((s) => String(s.studentId) === String(req.user._id))
  ).length;

  res.json({
    success: true,
    data: {
      enrolledCourses: student?.enrolledCourses?.length || 0,
      semester: student?.semester || 1,
      cgpa: totalCredits ? Number((totalPoints / totalCredits).toFixed(2)) : student?.cgpa || 0,
      creditsCompleted: totalCredits,
      pendingAssignments,
      outstandingFees: challans.reduce((s, c) => s + c.amount, 0),
    },
  });
});
