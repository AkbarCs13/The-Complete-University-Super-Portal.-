import { Router } from 'express';
import * as c from '../controllers/communication.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator, createTicketValidator } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/my', c.getMyTickets);
router.get('/', c.getAllTickets);
router.post('/', createTicketValidator, c.createTicket);
router.get('/:id', objectIdValidator('id'), c.getTicketById);
router.post('/:id/replies', objectIdValidator('id'), c.addTicketReply);
router.patch('/:id/status', authorize('admin', 'hod'), objectIdValidator('id'), c.updateTicketStatus);
router.patch('/:id/assign', authorize('admin', 'hod'), objectIdValidator('id'), c.assignTicket);

export default router;
