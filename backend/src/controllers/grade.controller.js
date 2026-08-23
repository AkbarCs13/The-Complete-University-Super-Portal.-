import { Grade } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { assertSelfOrStaff } from './_helpers.js';

export const getAllGrades = asyncHandler(async (req, res) => {
  const query = req.user.role === 'student' ? { studentId: req.user._id } : {};
  const grades = await Grade.find(query).sort({ semester: -1 });
  res.json({ success: true, data: grades });
});

export const getStudentGrades = asyncHandler(async (req, res) => {
  assertSelfOrStaff(req, req.params.studentId);
  const grades = await Grade.find({ studentId: req.params.studentId }).sort({ semester: -1 });
  res.json({ success: true, data: grades });
});

export const getCourseGrades = asyncHandler(async (req, res) => {
  const query = { courseId: req.params.courseId };
  if (req.user.role === 'student') query.studentId = req.user._id;
  const grades = await Grade.find(query);
  res.json({ success: true, data: grades });
});

export const submitGrade = asyncHandler(async (req, res) => {
  const grade = await Grade.findOneAndUpdate(
    { studentId: req.body.studentId, courseId: req.body.courseId, semester: req.body.semester },
    { ...req.body, gradedBy: req.user._id },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );
  res.status(201).json({ success: true, message: 'Grade recorded', data: grade });
});

export const updateGrade = asyncHandler(async (req, res) => {
  const grade = await Grade.findByIdAndUpdate(
    req.params.id,
    { ...req.body, gradedBy: req.user._id },
    { new: true, runValidators: true }
  );
  if (!grade) throw new ApiError(404, 'Grade not found');
  res.json({ success: true, message: 'Grade updated', data: grade });
});

export const generateTranscript = asyncHandler(async (req, res) => {
  assertSelfOrStaff(req, req.params.studentId);
  const grades = await Grade.find({ studentId: req.params.studentId }).sort({ semester: 1 });
  const totalCredits = grades.reduce((s, g) => s + g.credits, 0);
  const totalPoints = grades.reduce((s, g) => s + g.gpaPoints * g.credits, 0);
  res.json({
    success: true,
    data: {
      grades,
      totalCredits,
      cgpa: totalCredits ? Number((totalPoints / totalCredits).toFixed(2)) : 0,
    },
  });
});
