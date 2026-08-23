import { Router } from 'express';
import * as controller from '../controllers/course.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator, createCourseValidator } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.get('/', controller.getAllCourses);
router.get('/:id', objectIdValidator('id'), controller.getCourseById);
router.post('/', authorize('admin'), createCourseValidator, controller.createCourse);
router.put('/:id', authorize('admin'), objectIdValidator('id'), controller.updateCourse);
router.delete('/:id', authorize('admin'), objectIdValidator('id'), controller.deleteCourse);
router.post('/:id/enroll', objectIdValidator('id'), controller.enrollInCourse);

export default router;
