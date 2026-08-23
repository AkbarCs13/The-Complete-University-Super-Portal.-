import { User, Teacher } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';

export const getAllTeachers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 50, search, department } = req.query;
  const query = { role: { $in: ['teacher', 'hod'] } };

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }
  if (department) query.department = department;

  const teachers = await User.find(query)
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .sort({ createdAt: -1 });

  const total = await User.countDocuments(query);

  res.json({
    success: true,
    data: teachers,
    pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
  });
});

export const getTeacherById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Teacher not found');
  res.json({ success: true, data: user });
});

export const createTeacher = asyncHandler(async (req, res) => {
  const { email, password, name, department, designation } = req.body;

  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(400, 'Email already registered');

  const user = await User.create({
    email, password, name, role: 'teacher', department, designation,
    avatar: name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2),
  });

  res.status(201).json({ success: true, message: 'Teacher created', data: user });
});

export const updateTeacher = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!user) throw new ApiError(404, 'Teacher not found');
  res.json({ success: true, message: 'Teacher updated', data: user });
});

export const deleteTeacher = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new ApiError(404, 'Teacher not found');
  res.json({ success: true, message: 'Teacher deleted' });
});
