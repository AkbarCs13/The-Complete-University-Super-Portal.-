import { Router } from 'express';
import * as c from '../controllers/attendance.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator, markAttendanceValidator } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/', c.getAllAttendance);
router.get('/course/:courseId', objectIdValidator('courseId'), c.getAttendanceByCourse);
router.get('/student/:studentId', objectIdValidator('studentId'), c.getStudentAttendance);
router.get('/stats/:courseId', objectIdValidator('courseId'), c.getAttendanceStats);
router.post('/', authorize('admin', 'hod', 'teacher'), markAttendanceValidator, c.markAttendance);
router.post('/bulk', authorize('admin', 'hod', 'teacher'), c.markBulkAttendance);

export default router;
