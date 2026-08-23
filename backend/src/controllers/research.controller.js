import { ResearchProfile } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { STAFF_ROLES } from './_helpers.js';

const canEdit = (req, profile) =>
  STAFF_ROLES.includes(req.user.role) ||
  String(profile.studentId) === String(req.user._id) ||
  String(profile.supervisorId) === String(req.user._id);

export const getAllProfiles = asyncHandler(async (req, res) => {
  const query = req.user.role === 'student' ? { studentId: req.user._id } : {};
  const profiles = await ResearchProfile.find(query).sort({ createdAt: -1 });
  res.json({ success: true, data: profiles });
});

export const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await ResearchProfile.findOne({
    $or: [{ studentId: req.user._id }, { supervisorId: req.user._id }],
  });
  res.json({ success: true, data: profile });
});

export const getProfileById = asyncHandler(async (req, res) => {
  const profile = await ResearchProfile.findById(req.params.id);
  if (!profile) throw new ApiError(404, 'Research profile not found');
  if (!canEdit(req, profile)) throw new ApiError(403, 'Not permitted');
  res.json({ success: true, data: profile });
});

export const createProfile = asyncHandler(async (req, res) => {
  const profile = await ResearchProfile.create(req.body);
  res.status(201).json({ success: true, message: 'Research profile created', data: profile });
});

export const updateResearchProfile = asyncHandler(async (req, res) => {
  const profile = await ResearchProfile.findById(req.params.id);
  if (!profile) throw new ApiError(404, 'Research profile not found');
  if (!canEdit(req, profile)) throw new ApiError(403, 'Not permitted');
  Object.assign(profile, req.body);
  await profile.save();
  res.json({ success: true, message: 'Profile updated', data: profile });
});

export const addMilestone = asyncHandler(async (req, res) => {
  const profile = await ResearchProfile.findById(req.params.id);
  if (!profile) throw new ApiError(404, 'Research profile not found');
  if (!canEdit(req, profile)) throw new ApiError(403, 'Not permitted');
  profile.milestones.push(req.body);
  await profile.save();
  res.status(201).json({ success: true, message: 'Milestone added', data: profile });
});

export const updateMilestone = asyncHandler(async (req, res) => {
  const profile = await ResearchProfile.findById(req.params.profileId);
  if (!profile) throw new ApiError(404, 'Research profile not found');
  if (!canEdit(req, profile)) throw new ApiError(403, 'Not permitted');
  const milestone = profile.milestones.id(req.params.milestoneId);
  if (!milestone) throw new ApiError(404, 'Milestone not found');
  Object.assign(milestone, req.body);
  if (req.body.status === 'completed' && !milestone.completedDate) {
    milestone.completedDate = new Date();
  }
  await profile.save();
  res.json({ success: true, message: 'Milestone updated', data: profile });
});

export const addPublication = asyncHandler(async (req, res) => {
  const profile = await ResearchProfile.findById(req.params.id);
  if (!profile) throw new ApiError(404, 'Research profile not found');
  if (!canEdit(req, profile)) throw new ApiError(403, 'Not permitted');
  profile.publications.push(req.body);
  await profile.save();
  res.status(201).json({ success: true, message: 'Publication added', data: profile });
});
