import { Router } from 'express';
import * as c from '../controllers/misc.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', c.getDashboardStats);
router.get('/admin', authorize('admin', 'hod', 'accounts', 'library_officer', 'exam_officer', 'admission_officer', 'hostel_officer', 'research_officer'), c.getAdminDashboard);
router.get('/teacher', authorize('admin', 'hod', 'teacher'), c.getTeacherDashboard);
router.get('/student', c.getStudentDashboard);

export default router;
