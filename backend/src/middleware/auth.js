import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import config from '../config/index.js';

const extractToken = (req) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return null; // refresh cookie is scoped to /api/auth and is NOT an access token
};

/**
 * Verifies the access token and loads the user.
 *
 * Rejects when:
 *  • no / malformed / expired token
 *  • the user was deleted or deactivated
 *  • the password changed after the token was issued
 *  • the token version is stale (logout-all was invoked)
 */
export const protect = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwt.secret);
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    return res.status(401).json({
      success: false,
      error: expired ? 'Access token expired' : 'Invalid authentication token',
      code: expired ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID',
    });
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    return res.status(401).json({ success: false, error: 'Account no longer exists' });
  }
  if (!user.isActive) {
    return res.status(403).json({ success: false, error: 'Account is deactivated' });
  }
  if (user.passwordChangedAfter(decoded.iat)) {
    return res.status(401).json({
      success: false,
      error: 'Password was changed. Please sign in again.',
      code: 'TOKEN_EXPIRED',
    });
  }
  if ((decoded.tv ?? 0) !== (user.tokenVersion ?? 0)) {
    return res.status(401).json({
      success: false,
      error: 'Session was revoked. Please sign in again.',
      code: 'TOKEN_EXPIRED',
    });
  }

  req.user = user;
  next();
};

/**
 * Attaches req.user when a valid token is present but never rejects.
 * Used by endpoints that are public yet return richer data when signed in.
 */
export const optionalAuth = async (req, res, next) => {
  const token = extractToken(req);
  if (token) {
    try {
      const decoded = jwt.verify(token, config.jwt.secret);
      const user = await User.findById(decoded.id);
      if (user?.isActive && !user.passwordChangedAfter(decoded.iat)) req.user = user;
    } catch {
      /* anonymous access is permitted here */
    }
  }
  next();
};

/**
 * Role gate. Always applied AFTER `protect`.
 * This is the authoritative check — the React UI is only cosmetic.
 */
export const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      error: 'You do not have permission to perform this action',
    });
  }
  next();
};

export const adminOnly = authorize('admin');
export const facultyAccess = authorize('admin', 'hod', 'teacher');
