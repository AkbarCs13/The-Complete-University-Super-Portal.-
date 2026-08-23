import { AdmissionApplication } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';

export const submitApplication = asyncHandler(async (req, res) => {
  const existing = await AdmissionApplication.findOne({
    email: req.body.email,
    program: req.body.program,
  });
  if (existing) throw new ApiError(400, 'An application for this program already exists');

  const app = await AdmissionApplication.create(req.body);
  res.status(201).json({
    success: true,
    message: 'Application submitted successfully',
    data: { id: app._id, status: app.status, appliedDate: app.appliedDate },
  });
});

export const getAllApplications = asyncHandler(async (req, res) => {
  const { status, program, page = 1, limit = 50 } = req.query;
  const query = {};
  if (status) query.status = status;
  if (program) query.program = program;

  const [data, total] = await Promise.all([
    AdmissionApplication.find(query)
      .skip((page - 1) * limit)
      .limit(parseInt(limit, 10))
      .sort({ appliedDate: -1 }),
    AdmissionApplication.countDocuments(query),
  ]);

  res.json({
    success: true,
    data,
    pagination: { page: parseInt(page, 10), limit: parseInt(limit, 10), total, pages: Math.ceil(total / limit) },
  });
});

export const getApplicationById = asyncHandler(async (req, res) => {
  const app = await AdmissionApplication.findById(req.params.id);
  if (!app) throw new ApiError(404, 'Application not found');
  res.json({ success: true, data: app });
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const app = await AdmissionApplication.findByIdAndUpdate(
    req.params.id,
    { ...req.body, reviewedBy: req.user._id },
    { new: true, runValidators: true }
  );
  if (!app) throw new ApiError(404, 'Application not found');
  res.json({ success: true, message: 'Application updated', data: app });
});

/** Public: applicant checks own status by email — returns minimal fields only */
export const checkApplicationStatus = asyncHandler(async (req, res) => {
  const app = await AdmissionApplication.findOne({ email: req.params.email }).select(
    'applicantName program status appliedDate meritPosition'
  );
  if (!app) throw new ApiError(404, 'No application found for this email');
  res.json({ success: true, data: app });
});

/** Public: merit list — only non-sensitive fields */
export const getMeritList = asyncHandler(async (req, res) => {
  const apps = await AdmissionApplication.find({
    status: { $in: ['merit_list', 'offered', 'confirmed'] },
  })
    .select('applicantName program marksPercentage meritPosition status')
    .sort({ marksPercentage: -1 });
  res.json({ success: true, data: apps });
});

export const getAdmissionStats = asyncHandler(async (req, res) => {
  const apps = await AdmissionApplication.find().select('status');
  res.json({
    success: true,
    data: {
      total: apps.length,
      submitted: apps.filter((a) => a.status === 'submitted').length,
      underReview: apps.filter((a) => a.status === 'under_review').length,
      shortlisted: apps.filter((a) => a.status === 'shortlisted').length,
      offered: apps.filter((a) => a.status === 'offered').length,
      confirmed: apps.filter((a) => a.status === 'confirmed').length,
      rejected: apps.filter((a) => a.status === 'rejected').length,
    },
  });
});
