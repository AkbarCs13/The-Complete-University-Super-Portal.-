import { Assignment } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';

export const getAllAssignments = asyncHandler(async (req, res) => {
  const { page = 1, limit = 50, courseId, status, search } = req.query;
  const query = {};
  if (courseId) query.courseId = courseId;
  if (status) query.status = status;
  if (search) query.title = { $regex: search, $options: 'i' };

  const assignments = await Assignment.find(query)
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .sort({ dueDate: 1 });

  const total = await Assignment.countDocuments(query);

  res.json({
    success: true,
    data: assignments,
    pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
  });
});

export const getAssignmentById = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new ApiError(404, 'Assignment not found');
  res.json({ success: true, data: assignment });
});

export const createAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.create({
    ...req.body,
    createdBy: req.user._id,
  });
  res.status(201).json({ success: true, message: 'Assignment created', data: assignment });
});

export const updateAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!assignment) throw new ApiError(404, 'Assignment not found');
  res.json({ success: true, message: 'Assignment updated', data: assignment });
});

export const deleteAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findByIdAndDelete(req.params.id);
  if (!assignment) throw new ApiError(404, 'Assignment not found');
  res.json({ success: true, message: 'Assignment deleted' });
});

export const submitAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new ApiError(404, 'Assignment not found');

  if (assignment.status === 'closed') {
    throw new ApiError(400, 'Assignment is closed');
  }

  const alreadySubmitted = assignment.submissions.find(s => s.studentId.toString() === req.user._id.toString());
  if (alreadySubmitted) {
    throw new ApiError(400, 'Already submitted');
  }

  assignment.submissions.push({
    studentId: req.user._id,
    studentName: req.user.name,
    fileName: req.body.fileName || 'submission.pdf',
    fileUrl: req.body.fileUrl,
    status: 'pending',
  });

  await assignment.save();
  res.json({ success: true, message: 'Submitted successfully' });
});

export const gradeSubmission = asyncHandler(async (req, res) => {
  const { assignmentId, submissionId } = req.params;
  const { grade, feedback } = req.body;

  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) throw new ApiError(404, 'Assignment not found');

  const submission = assignment.submissions.id(submissionId);
  if (!submission) throw new ApiError(404, 'Submission not found');

  submission.grade = grade;
  submission.feedback = feedback;
  submission.status = 'graded';

  await assignment.save();
  res.json({ success: true, message: 'Graded successfully', data: submission });
});
