import { Router } from 'express';
import * as c from '../controllers/upload.controller.js';
import { protect } from '../middleware/auth.js';
import { upload, handleUploadErrors } from '../middleware/upload.js';
import { objectIdValidator } from '../middleware/validate.js';

const router = Router();
router.use(protect); // every file operation requires authentication

router.get('/', c.listMyFiles);
router.post('/', upload.single('file'), handleUploadErrors, c.uploadFile);
router.get('/:id', objectIdValidator('id'), c.downloadFile);
router.delete('/:id', objectIdValidator('id'), c.deleteFile);

export default router;
