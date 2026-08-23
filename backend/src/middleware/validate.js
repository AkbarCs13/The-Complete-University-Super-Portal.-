import { validationResult, body, param, query } from 'express-validator';

/**
 * Validation middleware - checks for validation errors
 */
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      errors: errors.array().map(e => ({
        field: e.path,
        message: e.msg,
      })),
    });
  }
  next();
};

// ==================== Auth Validators ====================

const strongPassword = (field = 'password') =>
  body(field)
    .isLength({ min: 10 }).withMessage('Password must be at least 10 characters')
    .matches(/[a-z]/).withMessage('Password must contain a lowercase letter')
    .matches(/[A-Z]/).withMessage('Password must contain an uppercase letter')
    .matches(/\d/).withMessage('Password must contain a number');

/**
 * SECURITY: `role` is deliberately NOT accepted here. Any role supplied by a
 * client is rejected outright rather than silently ignored, so probing for a
 * privilege-escalation path fails loudly.
 */
export const registerValidator = [
  body('email').isEmail().normalizeEmail().withMessage('A valid email is required'),
  strongPassword('password'),
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name is required'),
  body('department').optional().trim().escape(),
  body('phone').optional().trim().escape(),
  body('role')
    .not().exists()
    .withMessage('Role cannot be set during registration'),
  body('isActive')
    .not().exists()
    .withMessage('Account status cannot be set during registration'),
  validate,
];

export const loginValidator = [
  body('email').isEmail().normalizeEmail().withMessage('A valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
];

export const changePasswordValidator = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  strongPassword('newPassword'),
  validate,
];

/** Admin-only user creation — role IS permitted, but only from this path. */
export const adminCreateUserValidator = [
  body('email').isEmail().normalizeEmail(),
  strongPassword('password'),
  body('name').trim().isLength({ min: 2, max: 100 }),
  body('role').isIn([
    'admin', 'hod', 'teacher', 'student', 'accounts',
    'library_officer', 'exam_officer', 'admission_officer',
    'hostel_officer', 'research_officer',
  ]).withMessage('A valid role is required'),
  validate,
];

// ==================== Student Validators ====================
export const createStudentValidator = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('name').trim().notEmpty(),
  body('registrationNumber').trim().notEmpty(),
  body('rollNumber').trim().notEmpty(),
  body('program').trim().notEmpty(),
  body('batch').trim().notEmpty(),
  body('admissionDate').isISO8601(),
  validate,
];

// ==================== Course Validators ====================
export const createCourseValidator = [
  body('name').trim().notEmpty().withMessage('Course name is required'),
  body('code').trim().notEmpty().withMessage('Course code is required'),
  body('department').trim().notEmpty(),
  body('instructorId').isMongoId(),
  body('credits').isInt({ min: 1, max: 6 }),
  validate,
];

// ==================== Assignment Validators ====================
export const createAssignmentValidator = [
  body('title').trim().notEmpty(),
  body('courseId').isMongoId(),
  body('description').trim().notEmpty(),
  body('dueDate').isISO8601(),
  body('totalMarks').isInt({ min: 1 }),
  validate,
];

// ==================== Exam Validators ====================
export const createExamValidator = [
  body('title').trim().notEmpty(),
  body('courseId').isMongoId(),
  body('type').isIn(['midterm', 'final', 'quiz', 'assignment']),
  body('date').isISO8601(),
  body('time').notEmpty(),
  body('duration').isInt({ min: 1 }),
  body('totalMarks').isInt({ min: 1 }),
  validate,
];

// ==================== Attendance Validators ====================
export const markAttendanceValidator = [
  body('courseId').isMongoId(),
  body('studentId').isMongoId(),
  body('date').isISO8601(),
  body('status').isIn(['present', 'absent', 'late', 'excused']),
  validate,
];

// ==================== Grade Validators ====================
export const submitGradeValidator = [
  body('studentId').isMongoId(),
  body('courseId').isMongoId(),
  body('semester').isInt({ min: 1 }),
  body('totalMarks').isInt({ min: 0 }),
  body('grade').trim().notEmpty(),
  body('gpaPoints').isFloat({ min: 0, max: 4 }),
  body('credits').isInt({ min: 1 }),
  validate,
];

// ==================== Ticket Validators ====================
export const createTicketValidator = [
  body('subject').trim().notEmpty(),
  body('description').trim().notEmpty(),
  body('category').isIn(['academic', 'technical', 'financial', 'administrative', 'other']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  validate,
];

// ==================== Announcement Validators ====================
export const createAnnouncementValidator = [
  body('title').trim().notEmpty(),
  body('content').trim().notEmpty(),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('audience').optional().isIn(['all', 'students', 'teachers', 'admin', 'department']),
  validate,
];

// ==================== Admission Validators ====================
export const createAdmissionValidator = [
  body('applicantName').trim().notEmpty(),
  body('email').isEmail().normalizeEmail(),
  body('phone').trim().notEmpty(),
  body('program').trim().notEmpty(),
  body('marksPercentage').isFloat({ min: 0, max: 100 }),
  validate,
];

// ==================== Library Validators ====================
export const createBookValidator = [
  body('title').trim().notEmpty(),
  body('author').trim().notEmpty(),
  body('category').trim().notEmpty(),
  body('totalCopies').isInt({ min: 1 }),
  validate,
];

// ==================== Hostel Validators ====================
export const applyHostelValidator = [
  body('hostelId').isMongoId(),
  body('roomType').isIn(['single', 'double', 'triple']),
  validate,
];

// ==================== Common Validators ====================
export const objectIdValidator = (paramName = 'id') => [
  param(paramName).isMongoId().withMessage(`Invalid ${paramName}`),
  validate,
];

export const paginationValidator = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('search').optional().trim(),
  validate,
];
