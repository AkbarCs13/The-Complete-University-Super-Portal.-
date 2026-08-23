import { Router } from 'express';
import * as c from '../controllers/communication.controller.js';
import { protect } from '../middleware/auth.js';
import { objectIdValidator } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/inbox', c.getInbox);
router.get('/sent', c.getSent);
router.post('/', c.sendMessage);
router.get('/:id', objectIdValidator('id'), c.getMessageById);
router.patch('/:id/read', objectIdValidator('id'), c.markMessageRead);
router.delete('/:id', objectIdValidator('id'), c.deleteMessage);

export default router;
