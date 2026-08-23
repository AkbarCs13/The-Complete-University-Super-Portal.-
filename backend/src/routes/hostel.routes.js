import { Router } from 'express';
import * as c from '../controllers/hostel.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator, applyHostelValidator } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/hostels', c.getAllHostels);
router.get('/hostels/:id', objectIdValidator('id'), c.getHostelById);
router.post('/hostels', authorize('admin', 'hostel_officer'), c.createHostel);
router.put('/hostels/:id', authorize('admin', 'hostel_officer'), objectIdValidator('id'), c.updateHostel);

router.get('/applications/my', c.getMyApplications);
router.get('/applications', authorize('admin', 'hostel_officer'), c.getAllApplications);
router.post('/applications', applyHostelValidator, c.applyHostel);
router.put('/applications/:id', authorize('admin', 'hostel_officer'), objectIdValidator('id'), c.updateApplicationStatus);

export default router;
