import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { FileAsset, Course, Assignment } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { UPLOAD_ROOT } from '../middleware/upload.js';
import { STAFF_ROLES } from './_helpers.js';

/**
 * @route  POST /api/files
 * @access Private
 */
export const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'No file was received');

  const { context = 'general', contextId, visibility = 'private' } = req.body;

  // Students may never publish files publicly or to staff-only scopes.
  const requested = String(visibility);
  const effectiveVisibility =
    req.user.role === 'student' && requested !== 'private' ? 'private' : requested;

  const absolute = path.join(UPLOAD_ROOT, req.file.filename);
  const checksum = crypto
    .createHash('sha256')
    .update(fs.readFileSync(absolute))
    .digest('hex');

  const asset = await FileAsset.create({
    storageKey: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size,
    checksum,
    ownerId: req.user._id,
    context,
    contextId: contextId || undefined,
    visibility: effectiveVisibility,
  });

  res.status(201).json({
    success: true,
    message: 'File uploaded',
    data: {
      id: asset._id,
      originalName: asset.originalName,
      sizeBytes: asset.sizeBytes,
      mimeType: asset.mimeType,
      downloadUrl: `/api/files/${asset._id}`,
    },
  });
});

/** Authorisation for reading a stored file. Enforced on every download. */
const canAccess = async (asset, user) => {
  if (String(asset.ownerId) === String(user._id)) return true;
  if (asset.visibility === 'public') return true;
  if (user.role === 'admin') return true;
  if (asset.visibility === 'staff' && STAFF_ROLES.includes(user.role)) return true;

  // A teacher may read submissions for assignments on their own courses.
  if (asset.context === 'assignment-submission' && ['teacher', 'hod'].includes(user.role)) {
    const assignment = await Assignment.findById(asset.contextId).select('courseId');
    if (assignment) {
      const course = await Course.findById(assignment.courseId).select('instructorId');
      if (course && String(course.instructorId) === String(user._id)) return true;
    }
    return user.role === 'hod';
  }

  if (asset.visibility === 'course' && STAFF_ROLES.includes(user.role)) return true;
  return false;
};

/**
 * @route  GET /api/files/:id
 * @access Private — streams the file only after an authorisation check.
 */
export const downloadFile = asyncHandler(async (req, res) => {
  const asset = await FileAsset.findById(req.params.id);
  if (!asset) throw new ApiError(404, 'File not found');

  if (!(await canAccess(asset, req.user))) {
    throw new ApiError(403, 'You do not have permission to access this file');
  }

  const absolute = path.join(UPLOAD_ROOT, asset.storageKey);
  // Defence in depth: confirm the resolved path is still inside the upload root.
  if (!absolute.startsWith(UPLOAD_ROOT) || !fs.existsSync(absolute)) {
    throw new ApiError(404, 'Stored file is missing');
  }

  await FileAsset.findByIdAndUpdate(asset._id, { $inc: { downloadCount: 1 } });

  // Force download, never inline execution.
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(asset.originalName)}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  fs.createReadStream(absolute).pipe(res);
});

/**
 * @route  GET /api/files
 * @access Private — lists only the caller's own files.
 */
export const listMyFiles = asyncHandler(async (req, res) => {
  const files = await FileAsset.find({ ownerId: req.user._id })
    .select('-storageKey -checksum')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ success: true, data: files });
});

/**
 * @route  DELETE /api/files/:id
 * @access Private — owner or admin only.
 */
export const deleteFile = asyncHandler(async (req, res) => {
  const asset = await FileAsset.findById(req.params.id);
  if (!asset) throw new ApiError(404, 'File not found');
  if (String(asset.ownerId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not permitted');
  }

  const absolute = path.join(UPLOAD_ROOT, asset.storageKey);
  if (absolute.startsWith(UPLOAD_ROOT) && fs.existsSync(absolute)) {
    fs.unlinkSync(absolute);
  }
  await asset.deleteOne();

  res.json({ success: true, message: 'File deleted' });
});
