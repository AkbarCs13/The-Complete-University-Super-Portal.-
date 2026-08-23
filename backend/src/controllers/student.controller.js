import { User, Student, Course, Grade, Attendance } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { assertSelfOrStaff } from './_helpers.js';

export const getAllStudents = asyncHandler(async (req, res) => {
  // Students are not allowed to enumerate the student directory
  if (req.user.role === 'student') {
    throw new ApiError(403, 'Not permitted to list students');
  }

  const { page = 1, limit = 50, search, department, status } = req.query;
  const query = { role: 'student' };

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }
  if (department) query.department = department;
  if (status) query.isActive = status === 'active';
  if (req.user.role === 'hod') query.department = req.user.department;

  const [users, total] = await Promise.all([
    User.find(query).skip((page - 1) * limit).limit(parseInt(limit, 10)).sort({ createdAt: -1 }),
    User.countDocuments(query),
  ]);

  // Merge in the academic record
  const profiles = await Student.find({ userId: { $in: users.map((u) => u._id) } });
  const byUser = new Map(profiles.map((p) => [String(p.userId), p]));
  const data = users.map((u) => {
    const p = byUser.get(String(u._id));
    return {
      ...u.toJSON(),
      rollNumber: p?.rollNumber || '',
      registrationNumber: p?.registrationNumber || '',
      program: p?.program || '',
      batch: p?.batch || '',
      semester: p?.semester || 1,
      cgpa: p?.cgpa || 0,
      gpa: p?.cgpa || 0,
      status: p?.status || 'active',
      enrolledCourses: p?.enrolledCourses || [],
    };
  });

  res.json({
    success: true,
    data,
    pagination: { page: parseInt(page, 10), limit: parseInt(limit, 10), total, pages: Math.ceil(total / limit) },
  });
});

export const getStudentById = asyncHandler(async (req, res) => {
  assertSelfOrStaff(req, req.params.id);
  const user = await User.findById(req.params.id);
  if (!user || user.role !== 'student') throw new ApiError(404, 'Student not found');
  const profile = await Student.findOne({ userId: user._id });
  res.json({ success: true, data: { ...user.toJSON(), ...(profile?.toJSON() || {}) } });
});

export const createStudent = asyncHandler(async (req, res) => {
  const { email, password, name, department, registrationNumber, rollNumber, program, batch, section, admissionDate } = req.body;

  if (await User.findOne({ email })) throw new ApiError(400, 'Email already registered');
  if (await Student.findOne({ rollNumber })) throw new ApiError(400, 'Roll number already in use');

  const user = await User.create({
    email,
    password,
    name,
    role: 'student',
    department,
    avatar: name.split(' ').map((n) => n[0]).join('').toUpperCase().substring(0, 2),
  });

  const student = await Student.create({
    userId: user._id,
    registrationNumber,
    rollNumber,
    program,
    batch,
    section: section || 'A',
    admissionDate: admissionDate || new Date(),
    semester: 1,
    status: 'active',
  });

  res.status(201).json({ success: true, message: 'Student created', data: { ...user.toJSON(), ...student.toJSON() } });
});

export const updateStudent = asyncHandler(async (req, res) => {
  const { name, email, department, phone, address, program, batch, section, semester, cgpa, status } = req.body;

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Student not found');

  Object.assign(user, {
    ...(name && { name }),
    ...(email && { email }),
    ...(department && { department }),
    ...(phone && { phone }),
    ...(address && { address }),
  });
  await user.save();

  const profile = await Student.findOneAndUpdate(
    { userId: user._id },
    {
      ...(program && { program }),
      ...(batch && { batch }),
      ...(section && { section }),
      ...(semester !== undefined && { semester }),
      ...(cgpa !== undefined && { cgpa }),
      ...(status && { status }),
    },
    { new: true }
  );

  res.json({ success: true, message: 'Student updated', data: { ...user.toJSON(), ...(profile?.toJSON() || {}) } });
});

export const deleteStudent = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new ApiError(404, 'Student not found');
  await Student.deleteOne({ userId: user._id });
  res.json({ success: true, message: 'Student deleted' });
});

export const enrollInCourse = asyncHandler(async (req, res) => {
  assertSelfOrStaff(req, req.params.id);
  const { courseId } = req.body;

  const [student, course] = await Promise.all([
    Student.findOne({ userId: req.params.id }),
    Course.findById(courseId),
  ]);
  if (!student) throw new ApiError(404, 'Student profile not found');
  if (!course) throw new ApiError(404, 'Course not found');
  if (student.enrolledCourses.some((c) => String(c) === String(courseId))) {
    throw new ApiError(400, 'Already enrolled in this course');
  }
  if (course.students >= course.maxStudents) throw new ApiError(400, 'Course is full');

  student.enrolledCourses.push(courseId);
  await student.save();

  course.students += 1;
  course.enrolledStudents.push(req.params.id);
  await course.save();

  res.json({ success: true, message: 'Enrolled successfully', data: student });
});

export const getStudentResults = asyncHandler(async (req, res) => {
  assertSelfOrStaff(req, req.params.id);
  const grades = await Grade.find({ studentId: req.params.id }).sort({ semester: -1 });
  res.json({ success: true, data: grades });
});

export const getStudentAttendance = asyncHandler(async (req, res) => {
  assertSelfOrStaff(req, req.params.id);
  const records = await Attendance.find({ studentId: req.params.id }).sort({ date: -1 });
  res.json({ success: true, data: records });
});
