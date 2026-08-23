import { Router } from 'express';
import * as c from '../controllers/grade.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator, submitGradeValidator } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/', c.getAllGrades);
router.get('/student/:studentId', objectIdValidator('studentId'), c.getStudentGrades);
router.get('/course/:courseId', objectIdValidator('courseId'), c.getCourseGrades);
router.get('/transcript/:studentId', objectIdValidator('studentId'), c.generateTranscript);
router.post('/', authorize('admin', 'hod', 'teacher', 'exam_officer'), submitGradeValidator, c.submitGrade);
router.put('/:id', authorize('admin', 'hod', 'teacher', 'exam_officer'), objectIdValidator('id'), c.updateGrade);

export default router;
