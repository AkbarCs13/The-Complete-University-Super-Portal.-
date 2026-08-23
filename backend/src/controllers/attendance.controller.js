import { Attendance } from '../models/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { assertSelfOrStaff } from './_helpers.js';

export const getAllAttendance = asyncHandler(async (req, res) => {
  // Students only ever see their own records
  const query = req.user.role === 'student' ? { studentId: req.user._id } : {};
  const records = await Attendance.find(query).sort({ date: -1 }).limit(500);
  res.json({ success: true, data: records });
});

export const getAttendanceByCourse = asyncHandler(async (req, res) => {
  const query = { courseId: req.params.courseId };
  if (req.user.role === 'student') query.studentId = req.user._id;
  const records = await Attendance.find(query).sort({ date: -1 });
  res.json({ success: true, data: records });
});

export const getStudentAttendance = asyncHandler(async (req, res) => {
  assertSelfOrStaff(req, req.params.studentId);
  const records = await Attendance.find({ studentId: req.params.studentId }).sort({ date: -1 });
  res.json({ success: true, data: records });
});

export const markAttendance = asyncHandler(async (req, res) => {
  const { courseId, studentId, date, status } = req.body;
  const record = await Attendance.findOneAndUpdate(
    { courseId, studentId, date: new Date(date) },
    { status, markedBy: req.user._id },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, message: 'Attendance marked', data: record });
});

export const markBulkAttendance = asyncHandler(async (req, res) => {
  const { courseId, date, records = [] } = req.body;
  if (!records.length) {
    return res.status(400).json({ success: false, error: 'records array is required' });
  }
  const ops = records.map((r) => ({
    updateOne: {
      filter: { courseId, studentId: r.studentId, date: new Date(date) },
      update: { $set: { status: r.status, markedBy: req.user._id } },
      upsert: true,
    },
  }));
  await Attendance.bulkWrite(ops);
  res.json({ success: true, message: `Attendance marked for ${records.length} students` });
});

export const getAttendanceStats = asyncHandler(async (req, res) => {
  const query = { courseId: req.params.courseId };
  if (req.user.role === 'student') query.studentId = req.user._id;
  const records = await Attendance.find(query);
  const attended = records.filter((r) => r.status === 'present' || r.status === 'late').length;
  res.json({
    success: true,
    data: {
      total: records.length,
      present: records.filter((r) => r.status === 'present').length,
      absent: records.filter((r) => r.status === 'absent').length,
      late: records.filter((r) => r.status === 'late').length,
      excused: records.filter((r) => r.status === 'excused').length,
      rate: records.length ? Number(((attended / records.length) * 100).toFixed(1)) : 0,
    },
  });
});
