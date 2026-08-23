import { Router } from 'express';
import * as c from '../controllers/communication.controller.js';
import { protect, authorize, optionalAuth } from '../middleware/auth.js';
import { objectIdValidator, createAnnouncementValidator } from '../middleware/validate.js';

const router = Router();

// Public announcements are audience:'all' only (handled in controller)
router.get('/', optionalAuth, c.getAllAnnouncements);
router.get('/:id', optionalAuth, objectIdValidator('id'), c.getAnnouncementById);

router.post('/', protect, authorize('admin', 'hod', 'teacher'), createAnnouncementValidator, c.createAnnouncement);
router.put('/:id', protect, authorize('admin', 'hod'), objectIdValidator('id'), c.updateAnnouncement);
router.delete('/:id', protect, authorize('admin'), objectIdValidator('id'), c.deleteAnnouncement);

export default router;
