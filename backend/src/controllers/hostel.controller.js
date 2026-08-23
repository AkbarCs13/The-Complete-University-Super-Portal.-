import { Hostel, HostelApplication } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { crudFactory } from './_helpers.js';

const base = crudFactory(Hostel, { searchFields: ['name'], defaultSort: { name: 1 } });

export const getAllHostels = base.getAll;
export const getHostelById = base.getById;
export const createHostel = base.create;
export const updateHostel = base.update;

export const getAllApplications = asyncHandler(async (req, res) => {
  const apps = await HostelApplication.find().sort({ appliedDate: -1 });
  res.json({ success: true, data: apps });
});

export const getMyApplications = asyncHandler(async (req, res) => {
  const apps = await HostelApplication.find({ studentId: req.user._id }).sort({ appliedDate: -1 });
  res.json({ success: true, data: apps });
});

export const applyHostel = asyncHandler(async (req, res) => {
  const hostel = await Hostel.findById(req.body.hostelId);
  if (!hostel) throw new ApiError(404, 'Hostel not found');
  if (hostel.availableRooms <= 0) throw new ApiError(400, 'No rooms available in this hostel');

  const existing = await HostelApplication.findOne({
    studentId: req.user._id,
    status: { $in: ['pending', 'approved', 'allocated'] },
  });
  if (existing) throw new ApiError(400, 'You already have an active hostel application');

  const app = await HostelApplication.create({
    hostelId: req.body.hostelId,
    roomType: req.body.roomType,
    studentId: req.user._id,
    studentName: req.user.name,
    status: 'pending',
  });

  res.status(201).json({ success: true, message: 'Application submitted', data: app });
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const app = await HostelApplication.findById(req.params.id);
  if (!app) throw new ApiError(404, 'Application not found');

  const nextStatus = req.body.status;
  if (nextStatus === 'allocated' && app.status !== 'allocated') {
    await Hostel.findByIdAndUpdate(app.hostelId, { $inc: { availableRooms: -1 } });
  }

  Object.assign(app, req.body);
  await app.save();

  res.json({ success: true, message: 'Application updated', data: app });
});
