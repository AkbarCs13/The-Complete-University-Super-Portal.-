import { Router } from 'express';
import * as c from '../controllers/communication.controller.js';
import { protect } from '../middleware/auth.js';
import { objectIdValidator } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/', c.getMyNotifications);
router.get('/unread-count', c.getUnreadCount);
router.patch('/mark-all-read', c.markAllNotificationsRead);
router.patch('/:id/read', objectIdValidator('id'), c.markNotificationRead);
router.delete('/:id', objectIdValidator('id'), c.deleteNotification);

export default router;
