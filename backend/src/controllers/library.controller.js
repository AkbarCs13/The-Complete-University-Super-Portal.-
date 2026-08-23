import { Book, BorrowedBook } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { crudFactory } from './_helpers.js';

const base = crudFactory(Book, { searchFields: ['title', 'author', 'category'], defaultSort: { title: 1 } });

export const getAllBooks = base.getAll;
export const getBookById = base.getById;
export const updateBook = base.update;
export const deleteBook = base.remove;

export const createBook = asyncHandler(async (req, res) => {
  const book = await Book.create({
    ...req.body,
    availableCopies: req.body.availableCopies ?? req.body.totalCopies,
  });
  res.status(201).json({ success: true, message: 'Book added', data: book });
});

export const borrowBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) throw new ApiError(404, 'Book not found');
  if (book.availableCopies <= 0) throw new ApiError(400, 'No copies available');

  const activeLoans = await BorrowedBook.countDocuments({
    studentId: req.user._id,
    status: { $ne: 'returned' },
  });
  if (activeLoans >= 3) throw new ApiError(400, 'Borrow limit reached (max 3 books)');

  const already = await BorrowedBook.findOne({
    bookId: book._id,
    studentId: req.user._id,
    status: { $ne: 'returned' },
  });
  if (already) throw new ApiError(400, 'You already have this book');

  book.availableCopies -= 1;
  await book.save();

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 14);

  const borrowed = await BorrowedBook.create({
    bookId: book._id,
    bookTitle: book.title,
    studentId: req.user._id,
    studentName: req.user.name,
    dueDate,
  });

  res.status(201).json({ success: true, message: 'Book borrowed', data: borrowed });
});

export const returnBook = asyncHandler(async (req, res) => {
  const borrowed = await BorrowedBook.findById(req.params.id);
  if (!borrowed) throw new ApiError(404, 'Borrow record not found');
  if (String(borrowed.studentId) !== String(req.user._id) && !['admin', 'library_officer'].includes(req.user.role)) {
    throw new ApiError(403, 'Not permitted');
  }
  if (borrowed.status === 'returned') throw new ApiError(400, 'Already returned');

  const now = new Date();
  const overdueDays = Math.max(0, Math.ceil((now - borrowed.dueDate) / (1000 * 60 * 60 * 24)));

  borrowed.status = 'returned';
  borrowed.returnDate = now;
  borrowed.fine = overdueDays * 10;
  await borrowed.save();

  await Book.findByIdAndUpdate(borrowed.bookId, { $inc: { availableCopies: 1 } });

  res.json({
    success: true,
    message: overdueDays ? `Returned with Rs. ${borrowed.fine} late fee` : 'Book returned',
    data: borrowed,
  });
});

export const getMyBorrowedBooks = asyncHandler(async (req, res) => {
  const books = await BorrowedBook.find({ studentId: req.user._id }).sort({ issueDate: -1 });
  res.json({ success: true, data: books });
});
