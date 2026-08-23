import multer from 'multer';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { ApiError } from './errorHandler.js';

/**
 * SECURE UPLOAD PIPELINE
 * ──────────────────────
 * 1. Files are written OUTSIDE the web root — nothing is statically served.
 * 2. On-disk names are random hex; the original name is only metadata.
 *    This defeats path traversal, null-byte tricks and double-extension attacks.
 * 3. Extension AND MIME type must both appear on the allow-list.
 * 4. Executable / script types are rejected outright.
 * 5. Size is capped by multer before the file is fully buffered.
 */

const UPLOAD_ROOT = path.resolve(process.env.UPLOAD_PATH || './storage/uploads');
const MAX_BYTES = parseInt(process.env.MAX_FILE_SIZE, 10) || 5 * 1024 * 1024;

if (!fs.existsSync(UPLOAD_ROOT)) {
  fs.mkdirSync(UPLOAD_ROOT, { recursive: true, mode: 0o750 });
}

/** Extension → permitted MIME types. Both sides must match. */
const ALLOW_LIST = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.xls': ['application/vnd.ms-excel'],
  '.xlsx': ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  '.ppt': ['application/vnd.ms-powerpoint'],
  '.pptx': ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  '.txt': ['text/plain'],
  '.csv': ['text/csv', 'application/csv'],
  '.zip': ['application/zip', 'application/x-zip-compressed'],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.webp': ['image/webp'],
};

/** Always rejected, regardless of the declared MIME type. */
const BLOCKED_EXTENSIONS = new Set([
  '.exe', '.dll', '.so', '.dylib', '.bat', '.cmd', '.com', '.msi', '.scr',
  '.sh', '.bash', '.zsh', '.ps1', '.vbs', '.js', '.mjs', '.cjs', '.jar',
  '.php', '.phtml', '.py', '.rb', '.pl', '.cgi', '.asp', '.aspx', '.jsp',
  '.htaccess', '.htm', '.html', '.svg', // SVG can carry inline script
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_ROOT),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    // Random name — user input never reaches the filesystem path.
    cb(null, `${crypto.randomBytes(24).toString('hex')}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (!ext) return cb(new ApiError(400, 'Files must have an extension'));
  if (BLOCKED_EXTENSIONS.has(ext)) {
    return cb(new ApiError(400, `Files of type ${ext} are not permitted`));
  }
  if (file.originalname.includes('\0') || file.originalname.includes('..')) {
    return cb(new ApiError(400, 'Invalid filename'));
  }
  if (file.originalname.length > 200) {
    return cb(new ApiError(400, 'Filename is too long'));
  }

  const permittedMimes = ALLOW_LIST[ext];
  if (!permittedMimes) {
    return cb(new ApiError(400, `Files of type ${ext} are not accepted`));
  }
  if (!permittedMimes.includes(file.mimetype)) {
    // Declared MIME disagrees with the extension → likely disguised payload.
    return cb(new ApiError(400, 'File content does not match its extension'));
  }

  cb(null, true);
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_BYTES, files: 1, fields: 10 },
});

/** Converts multer's own errors into the standard API error shape. */
export const handleUploadErrors = (err, _req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `File exceeds the ${Math.round(MAX_BYTES / 1024 / 1024)} MB limit`
        : err.code === 'LIMIT_FILE_COUNT'
        ? 'Only one file may be uploaded at a time'
        : 'File upload failed';
    return res.status(400).json({ success: false, error: message });
  }
  next(err);
};

export { UPLOAD_ROOT, MAX_BYTES };
