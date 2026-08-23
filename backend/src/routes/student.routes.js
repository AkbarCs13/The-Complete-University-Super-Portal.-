import { Router } from 'express';
import * as controller from '../controllers/student.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator, createStudentValidator } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.get('/', controller.getAllStudents);
router.get('/:id', objectIdValidator('id'), controller.getStudentById);
router.post('/', authorize('admin'), createStudentValidator, controller.createStudent);
router.put('/:id', authorize('admin'), objectIdValidator('id'), controller.updateStudent);
router.delete('/:id', authorize('admin'), objectIdValidator('id'), controller.deleteStudent);
router.post('/:id/enroll', authorize('admin', 'student'), objectIdValidator('id'), controller.enrollInCourse);
router.get('/:id/results', objectIdValidator('id'), controller.getStudentResults);
router.get('/:id/attendance', objectIdValidator('id'), controller.getStudentAttendance);

export default router;
