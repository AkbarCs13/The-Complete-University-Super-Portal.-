import { Router } from 'express';
import * as c from '../controllers/finance.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/structures', c.getAllFeeStructures);
router.post('/structures', authorize('admin', 'accounts'), c.createFeeStructure);

router.get('/challans/my', c.getMyChallans);
router.get('/challans', authorize('admin', 'accounts'), c.getAllChallans);
router.post('/challans', authorize('admin', 'accounts'), c.generateChallan);

// Student-reachable steps — neither can settle a challan.
router.post('/challans/:id/initiate', objectIdValidator('id'), c.initiatePayment);
router.post('/challans/:id/declare', objectIdValidator('id'), c.declarePayment);

// The ONLY route that can set status = 'paid'.
router.post('/challans/:id/verify', authorize('admin', 'accounts'), objectIdValidator('id'), c.verifyPayment);

router.get('/challans/:id/receipt', objectIdValidator('id'), c.getReceipt);
router.get('/reports/summary', authorize('admin', 'accounts'), c.getFinanceSummary);

export default router;
