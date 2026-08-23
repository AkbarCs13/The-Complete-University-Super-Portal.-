import { Router } from 'express';
import * as controller from '../controllers/teacher.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.get('/', controller.getAllTeachers);
router.get('/:id', objectIdValidator('id'), controller.getTeacherById);
router.post('/', authorize('admin'), controller.createTeacher);
router.put('/:id', authorize('admin'), objectIdValidator('id'), controller.updateTeacher);
router.delete('/:id', authorize('admin'), objectIdValidator('id'), controller.deleteTeacher);

export default router;
