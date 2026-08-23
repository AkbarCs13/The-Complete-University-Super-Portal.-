import { Router } from 'express';
import * as c from '../controllers/library.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator, createBookValidator } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/books', c.getAllBooks);
router.get('/borrowed/my', c.getMyBorrowedBooks);
router.get('/books/:id', objectIdValidator('id'), c.getBookById);
router.post('/books', authorize('admin', 'library_officer'), createBookValidator, c.createBook);
router.put('/books/:id', authorize('admin', 'library_officer'), objectIdValidator('id'), c.updateBook);
router.delete('/books/:id', authorize('admin', 'library_officer'), objectIdValidator('id'), c.deleteBook);
router.post('/books/:id/borrow', objectIdValidator('id'), c.borrowBook);
router.post('/borrowed/:id/return', objectIdValidator('id'), c.returnBook);

export default router;
