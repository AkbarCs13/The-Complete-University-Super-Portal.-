import { Exam } from '../models/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { crudFactory } from './_helpers.js';

const base = crudFactory(Exam, { searchFields: ['title', 'courseName'], defaultSort: { date: 1 } });

export const getAllExams = base.getAll;
export const getExamById = base.getById;
export const updateExam = base.update;
export const deleteExam = base.remove;

export const createExam = asyncHandler(async (req, res) => {
  const exam = await Exam.create({ ...req.body, createdBy: req.user._id });
  res.status(201).json({ success: true, message: 'Exam scheduled', data: exam });
});

export const getStudentExamSchedule = asyncHandler(async (req, res) => {
  const exams = await Exam.find({ date: { $gte: new Date() } }).sort({ date: 1 });
  res.json({ success: true, data: exams });
});
