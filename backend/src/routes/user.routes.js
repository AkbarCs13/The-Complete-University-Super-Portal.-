import { Router } from 'express';
import { getAllUsers, getUserById, updateUser, deleteUser, toggleUserStatus } from '../controllers/user.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.get('/', authorize('admin', 'hod'), getAllUsers);
router.get('/:id', authorize('admin', 'hod'), objectIdValidator('id'), getUserById);
router.put('/:id', authorize('admin'), objectIdValidator('id'), updateUser);
router.delete('/:id', authorize('admin'), objectIdValidator('id'), deleteUser);
router.patch('/:id/toggle-status', authorize('admin'), objectIdValidator('id'), toggleUserStatus);

export default router;
