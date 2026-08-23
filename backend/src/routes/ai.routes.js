import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as c from '../controllers/ai.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Tighter budget than the general API — assistant calls are expensive.
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { success: false, error: 'Too many assistant requests. Please wait a moment.' },
});

router.use(protect);
router.get('/status', c.status);
router.post('/ask', aiLimiter, c.ask);

export default router;
