import { Router } from 'express';
import * as c from '../controllers/admission.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator, createAdmissionValidator } from '../middleware/validate.js';

const router = Router();

// ---- Public (prospective applicants) ----
router.post('/apply', createAdmissionValidator, c.submitApplication);
router.get('/status/:email', c.checkApplicationStatus);
router.get('/merit-list', c.getMeritList);

// ---- Protected (staff only) ----
router.use(protect, authorize('admin', 'admission_officer'));
router.get('/', c.getAllApplications);
router.get('/stats/summary', c.getAdmissionStats);
router.get('/:id', objectIdValidator('id'), c.getApplicationById);
router.put('/:id', objectIdValidator('id'), c.updateApplicationStatus);

export default router;
