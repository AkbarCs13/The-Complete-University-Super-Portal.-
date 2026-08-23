import { Router } from 'express';
import {
  register, login, logout, logoutAll, getMe, refreshToken, updateProfile, changePassword,
} from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.js';
import { registerValidator, loginValidator, changePasswordValidator } from '../middleware/validate.js';

const router = Router();

// Public. `register` is hard-limited to the student role inside the controller
// and is disabled entirely unless PUBLIC_REGISTRATION_ENABLED=true.
router.post('/register', registerValidator, register);
router.post('/login', loginValidator, login);

// Authenticated by the HttpOnly refresh cookie, not a bearer token.
router.post('/refresh', refreshToken);

// Private
router.post('/logout', protect, logout);
router.post('/logout-all', protect, logoutAll);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePasswordValidator, changePassword);

export default router;
