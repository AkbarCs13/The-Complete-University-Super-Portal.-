import { Router } from 'express';
import * as c from '../controllers/misc.controller.js';
import { protect, authorize, optionalAuth } from '../middleware/auth.js';
import { objectIdValidator } from '../middleware/validate.js';

const router = Router();

router.get('/', optionalAuth, c.getAllEvents);
router.get('/:id', optionalAuth, objectIdValidator('id'), c.getEventById);
router.post('/', protect, authorize('admin', 'hod'), c.createEvent);
router.put('/:id', protect, authorize('admin', 'hod'), objectIdValidator('id'), c.updateEvent);
router.delete('/:id', protect, authorize('admin'), objectIdValidator('id'), c.deleteEvent);

export default router;
