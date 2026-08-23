import { Router } from 'express';
import * as c from '../controllers/exam.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator, createExamValidator } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/', c.getAllExams);
router.get('/student/schedule', c.getStudentExamSchedule);
router.get('/:id', objectIdValidator('id'), c.getExamById);
router.post('/', authorize('admin', 'hod', 'teacher', 'exam_officer'), createExamValidator, c.createExam);
router.put('/:id', authorize('admin', 'hod', 'teacher', 'exam_officer'), objectIdValidator('id'), c.updateExam);
router.delete('/:id', authorize('admin', 'exam_officer'), objectIdValidator('id'), c.deleteExam);

export default router;
