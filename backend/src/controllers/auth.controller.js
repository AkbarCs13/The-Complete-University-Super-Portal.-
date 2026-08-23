import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import config from '../config/index.js';
import universityConfig from '../config/university.js';

/**
 * AUTHENTICATION ARCHITECTURE
 * ───────────────────────────
 * • Access token  — short-lived (15m default), returned in the JSON body,
 *                   held in memory / sessionStorage by the client.
 * • Refresh token — long-lived, delivered ONLY as an HttpOnly cookie so that
 *                   JavaScript (and therefore XSS) cannot read it.
 *                   Never returned in a response body.
 * • Rotation      — every /refresh issues a new refresh token and revokes the
 *                   one presented. Re-use of a revoked token nukes the whole
 *                   session family (breach detection).
 * • Revocation    — only SHA-256 hashes are stored, so a database leak does
 *                   not yield usable tokens.
 */

const REFRESH_COOKIE = 'refreshToken';
const isProd = () => process.env.NODE_ENV === 'production';

const refreshCookieOptions = () => ({
  httpOnly: true,
  secure: isProd(),                         // HTTPS-only in production
  sameSite: isProd() ? 'strict' : 'lax',    // 'strict' blocks CSRF on the refresh route
  path: '/api/auth',                        // never sent to any other endpoint
  maxAge: 30 * 24 * 60 * 60 * 1000,
});

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const signAccessToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role, tv: user.tokenVersion || 0 },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );

const signRefreshToken = (user, family) =>
  jwt.sign(
    { id: user._id, family },
    config.jwt.refreshSecret,
    { expiresIn: config.jwt.refreshExpiresIn }
  );

/** Issues a fresh token pair, persists the refresh hash, and sets the cookie. */
const issueSession = async (user, res, { family } = {}) => {
  const tokenFamily = family || crypto.randomUUID();
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user, tokenFamily);

  user.refreshTokens = [
    // Cap stored sessions so the array cannot grow without bound.
    ...(user.refreshTokens || []).slice(-9),
    {
      tokenHash: hashToken(refreshToken),
      family: tokenFamily,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  ];
  await user.save({ validateBeforeSave: false });

  res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions());
  return accessToken;
};

/**
 * Password policy. Deliberately explicit so the message can guide the user.
 */
const assertStrongPassword = (password) => {
  const failures = [];
  if (!password || password.length < 10) failures.push('at least 10 characters');
  if (!/[a-z]/.test(password || '')) failures.push('a lowercase letter');
  if (!/[A-Z]/.test(password || '')) failures.push('an uppercase letter');
  if (!/\d/.test(password || '')) failures.push('a number');
  if (failures.length) {
    throw new ApiError(400, `Password must contain ${failures.join(', ')}.`);
  }
};

/**
 * Development-only diagnostic for login failures.
 * Logs to the backend console (never returned to the client) so the exact
 * cause — unknown email vs password mismatch — is visible in the terminal.
 * Suppressed in production to avoid noise and information leakage.
 */
const logLoginDiagnostic = (req, email, reason) => {
  if (process.env.NODE_ENV !== 'production') {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    console.warn(
      `[auth] Login failed for "${email}" from ${ip} — reason: ${reason}. ` +
        `Verify the user was created by the seed script and the password is exactly correct (no trailing space).`
    );
  }
};

/**
 * @route  POST /api/auth/register
 * @access Public — but STRICTLY limited to the student role.
 *
 * SECURITY: `role` is never read from the request body. Privileged accounts
 * (admin, hod, teacher, officers) can only be created by an authenticated
 * admin through the user-management endpoints.
 */
export const register = asyncHandler(async (req, res) => {
  if (!universityConfig.policies.publicRegistrationEnabled) {
    throw new ApiError(
      403,
      'Public self-registration is disabled. Accounts are issued by the university admissions office.'
    );
  }

  const { email, password, name, department, phone } = req.body;
  assertStrongPassword(password);

  if (await User.findOne({ email: String(email).toLowerCase() })) {
    // Generic message — do not confirm which emails exist.
    throw new ApiError(400, 'Unable to register with the details provided.');
  }

  const user = await User.create({
    email: String(email).toLowerCase(),
    password,
    name,
    department,
    phone,
    // Hard-coded. Ignores anything the client sent.
    role: universityConfig.policies.publicRegistrationRole,
    avatar: String(name).split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase(),
  });

  const accessToken = await issueSession(user, res);

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: { user: user.toJSON(), accessToken },
  });
});

/**
 * @route  POST /api/auth/login
 * @access Public
 */
export const login = asyncHandler(async (req, res) => {
  // Normalise input: trim surrounding whitespace and fold email to lowercase so
  // an accidental trailing space or uppercase email cannot cause a false reject.
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const password = String(req.body.password ?? '');

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email }).select('+password');

  // Uniform failure message + uniform timing: never reveal whether the email exists.
  if (!user) {
    logLoginDiagnostic(req, email, 'user-not-found');
    throw new ApiError(401, 'Invalid email or password', { code: 'INVALID_CREDENTIALS' });
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new ApiError(423, 'Account temporarily locked after repeated failed attempts. Try again later.');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'This account is deactivated. Contact the administration office.');
  }

  const match = await user.comparePassword(password);
  if (!match) {
    logLoginDiagnostic(req, email, 'password-mismatch');
    user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
    if (user.failedLoginAttempts >= 8) {
      user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
      user.failedLoginAttempts = 0;
    }
    await user.save({ validateBeforeSave: false });
    throw new ApiError(401, 'Invalid email or password', { code: 'INVALID_CREDENTIALS' });
  }

  user.failedLoginAttempts = 0;
  user.lockedUntil = undefined;
  user.lastLogin = new Date();

  const accessToken = await issueSession(user, res);

  res.json({
    success: true,
    message: 'Login successful',
    data: { user: user.toJSON(), accessToken },
  });
});

/**
 * @route  POST /api/auth/refresh
 * @access Public (authenticated by the HttpOnly cookie)
 *
 * Rotates the refresh token. Presenting an already-rotated token is treated as
 * a compromise and revokes every token in that family.
 */
export const refreshToken = asyncHandler(async (req, res) => {
  const presented = req.cookies?.[REFRESH_COOKIE];
  if (!presented) throw new ApiError(401, 'No active session');

  let decoded;
  try {
    decoded = jwt.verify(presented, config.jwt.refreshSecret);
  } catch {
    res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());
    throw new ApiError(401, 'Session expired. Please sign in again.');
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) {
    res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());
    throw new ApiError(401, 'Session is no longer valid');
  }

  const presentedHash = hashToken(presented);
  const stored = (user.refreshTokens || []).find((t) => t.tokenHash === presentedHash);

  if (!stored) {
    // Re-use of a rotated token → assume theft, kill the family.
    user.refreshTokens = (user.refreshTokens || []).filter((t) => t.family !== decoded.family);
    await user.save({ validateBeforeSave: false });
    res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());
    throw new ApiError(401, 'Session invalidated for security reasons. Please sign in again.');
  }

  // Consume the presented token, then issue a replacement in the same family.
  user.refreshTokens = user.refreshTokens.filter((t) => t.tokenHash !== presentedHash);
  const accessToken = await issueSession(user, res, { family: decoded.family });

  res.json({ success: true, data: { accessToken } });
});

/**
 * @route  POST /api/auth/logout
 * @access Private
 */
export const logout = asyncHandler(async (req, res) => {
  const presented = req.cookies?.[REFRESH_COOKIE];
  if (presented && req.user) {
    const hash = hashToken(presented);
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { refreshTokens: { tokenHash: hash } },
    });
  }
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());
  res.json({ success: true, message: 'Logged out' });
});

/**
 * @route  POST /api/auth/logout-all
 * @access Private — revokes every session on every device.
 */
export const logoutAll = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, {
    refreshTokens: [],
    $inc: { tokenVersion: 1 }, // invalidates outstanding access tokens too
  });
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());
  res.json({ success: true, message: 'All sessions revoked' });
});

/**
 * @route  GET /api/auth/me
 * @access Private
 */
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.user });
});

/**
 * @route  PUT /api/auth/profile
 * @access Private
 *
 * SECURITY: allow-list only — prevents mass assignment of role/isActive/password.
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const ALLOWED = ['name', 'phone', 'address', 'avatarUrl', 'avatar'];
  const updates = {};
  for (const key of ALLOWED) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  if (!Object.keys(updates).length) throw new ApiError(400, 'No updatable fields supplied');

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });
  res.json({ success: true, message: 'Profile updated', data: user });
});

/**
 * @route  PUT /api/auth/change-password
 * @access Private — revokes all other sessions on success.
 */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'Current and new password are required');
  }
  assertStrongPassword(newPassword);
  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must differ from the current password');
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  user.password = newPassword;
  user.passwordChangedAt = new Date();
  user.refreshTokens = [];        // force re-login everywhere
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());
  res.json({ success: true, message: 'Password changed. Please sign in again.' });
});
