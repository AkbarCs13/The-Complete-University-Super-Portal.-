import { Router } from 'express';
import * as c from '../controllers/misc.controller.js';
import * as pdf from '../controllers/pdf.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

// JSON documents (lightweight)
router.get('/my', c.getMyDocuments);
router.get('/transcript', c.generateMyTranscript);
router.get('/enrollment-certificate', c.getEnrollmentCertificate);
router.get('/fee-receipt/:challanId', c.getFeeReceipt);

// Real server-generated PDFs
router.get('/roll-slip/:examId', pdf.rollNumberSlip);
router.get('/semester-result/:semester', pdf.semesterResult);
router.get('/transcript-pdf', pdf.transcript);
router.get('/fee-receipt-pdf/:challanId', pdf.feeReceipt);
router.get('/enrollment-certificate-pdf', pdf.enrollmentCertificate);

export default router;
