import { Router } from 'express';
import * as c from '../controllers/misc.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/', c.getAllDepartments);
router.get('/:id', objectIdValidator('id'), c.getDepartmentById);
router.post('/', authorize('admin'), c.createDepartment);
router.put('/:id', authorize('admin'), objectIdValidator('id'), c.updateDepartment);
router.delete('/:id', authorize('admin'), objectIdValidator('id'), c.deleteDepartment);

export default router;
