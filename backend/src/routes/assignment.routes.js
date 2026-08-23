import { Router } from 'express';
import * as controller from '../controllers/assignment.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator, createAssignmentValidator } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.get('/', controller.getAllAssignments);
router.get('/:id', objectIdValidator('id'), controller.getAssignmentById);
router.post('/', authorize('admin', 'hod', 'teacher'), createAssignmentValidator, controller.createAssignment);
router.put('/:id', authorize('admin', 'hod', 'teacher'), objectIdValidator('id'), controller.updateAssignment);
router.delete('/:id', authorize('admin', 'hod', 'teacher'), objectIdValidator('id'), controller.deleteAssignment);
router.post('/:id/submit', objectIdValidator('id'), controller.submitAssignment);
router.post('/:assignmentId/grade/:submissionId', authorize('admin', 'hod', 'teacher'), controller.gradeSubmission);

export default router;
