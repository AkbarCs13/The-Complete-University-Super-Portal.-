import { Course } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';

export const getAllCourses = asyncHandler(async (req, res) => {
  const { page = 1, limit = 50, search, department, instructorId } = req.query;
  const query = {};

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
    ];
  }
  if (department) query.department = department;
  if (instructorId) query.instructorId = instructorId;

  const courses = await Course.find(query)
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .sort({ createdAt: -1 });

  const total = await Course.countDocuments(query);

  res.json({
    success: true,
    data: courses,
    pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
  });
});

export const getCourseById = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found');
  res.json({ success: true, data: course });
});

export const createCourse = asyncHandler(async (req, res) => {
  const existing = await Course.findOne({ code: req.body.code });
  if (existing) throw new ApiError(400, 'Course code already exists');

  const course = await Course.create(req.body);
  res.status(201).json({ success: true, message: 'Course created', data: course });
});

export const updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!course) throw new ApiError(404, 'Course not found');
  res.json({ success: true, message: 'Course updated', data: course });
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findByIdAndDelete(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found');
  res.json({ success: true, message: 'Course deleted' });
});

export const enrollInCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found');

  if (course.students >= course.maxStudents) {
    throw new ApiError(400, 'Course is full');
  }

  if (course.enrolledStudents.includes(req.user._id)) {
    throw new ApiError(400, 'Already enrolled');
  }

  course.students += 1;
  course.enrolledStudents.push(req.user._id);
  await course.save();

  res.json({ success: true, message: 'Enrolled successfully' });
});
