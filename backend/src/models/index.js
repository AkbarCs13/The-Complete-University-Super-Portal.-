import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// ==================== User Schema ====================
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6, select: false },
  name: { type: String, required: true, trim: true },
  role: {
    type: String,
    enum: ['admin', 'hod', 'teacher', 'student', 'accounts', 'library_officer', 'exam_officer', 'admission_officer', 'hostel_officer', 'research_officer'],
    required: true,
    default: 'student',
  },
  department: { type: String, trim: true },
  designation: { type: String, trim: true },
  phone: { type: String, trim: true },
  address: { type: String, trim: true },
  avatar: { type: String, default: '' },
  avatarUrl: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date },
  passwordResetToken: { type: String, select: false },
  passwordResetExpires: { type: Date, select: false },

  // ── Session security ──────────────────────────────────────
  /** Only SHA-256 hashes are stored, so a DB leak yields no usable tokens. */
  refreshTokens: {
    type: [
      {
        tokenHash: { type: String, required: true },
        family: { type: String, required: true },
        expiresAt: { type: Date, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    default: [],
    select: false,
  },
  /** Bumped on password change / logout-all to invalidate live access tokens. */
  tokenVersion: { type: Number, default: 0 },
  passwordChangedAt: { type: Date },
  failedLoginAttempts: { type: Number, default: 0, select: false },
  lockedUntil: { type: Date, select: false },
}, { timestamps: true });

// Indexes that back the hottest lookups.
userSchema.index({ role: 1, department: 1 });
userSchema.index({ isActive: 1 });

const SALT_ROUNDS = parseInt(process.env.SALT_ROUNDS, 10) || 12;

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
  next();
});

userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * SECURITY: single choke-point that strips every secret from API responses.
 * Applies automatically to res.json() via Mongoose serialisation.
 */
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshTokens;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  delete obj.failedLoginAttempts;
  delete obj.lockedUntil;
  delete obj.tokenVersion;
  delete obj.__v;
  return obj;
};

/** True when the password changed after the supplied JWT was issued. */
userSchema.methods.passwordChangedAfter = function (jwtIssuedAtSeconds) {
  if (!this.passwordChangedAt) return false;
  return Math.floor(this.passwordChangedAt.getTime() / 1000) > jwtIssuedAtSeconds;
};

// ==================== Student Schema ====================
const studentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  registrationNumber: { type: String, required: true, unique: true },
  rollNumber: { type: String, required: true, unique: true },
  program: { type: String, required: true },
  batch: { type: String, required: true },
  section: { type: String, default: 'A' },
  semester: { type: Number, default: 1 },
  admissionDate: { type: Date, required: true },
  cgpa: { type: Number, default: 0, min: 0, max: 4 },
  creditsCompleted: { type: Number, default: 0 },
  fatherName: String,
  cnic: String,
  dateOfBirth: Date,
  bloodGroup: String,
  hostel: String,
  scholarship: String,
  status: {
    type: String,
    enum: ['active', 'inactive', 'pending', 'graduated', 'suspended'],
    default: 'active',
  },
  enrolledCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
}, { timestamps: true });

// ==================== Teacher Schema ====================
const teacherSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  employeeId: { type: String, required: true, unique: true },
  qualifications: [String],
  researchInterests: [String],
  office: String,
  joinedDate: Date,
  courses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
}, { timestamps: true });

// ==================== Department Schema ====================
const departmentSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  faculty: { type: String, required: true },
  headId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  headName: String,
  programs: [String],
  students: { type: Number, default: 0 },
  teachers: { type: Number, default: 0 },
  establishedYear: Number,
  description: String,
}, { timestamps: true });

// ==================== Program Schema ====================
const programSchema = new mongoose.Schema({
  name: { type: String, required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  degree: { type: String, enum: ['BS', 'MS', 'PhD', 'Associate'], required: true },
  duration: { type: Number, required: true },
  totalCredits: { type: Number, required: true },
  semesters: { type: Number, required: true },
}, { timestamps: true });

// ==================== Course Schema ====================
const courseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  code: { type: String, required: true, unique: true },
  department: { type: String, required: true },
  program: String,
  semester: Number,
  instructorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  instructorName: { type: String, required: true },
  students: { type: Number, default: 0 },
  maxStudents: { type: Number, default: 50 },
  progress: { type: Number, default: 0 },
  description: String,
  schedule: String,
  credits: { type: Number, required: true },
  rating: { type: Number, default: 0 },
  room: String,
  type: { type: String, enum: ['theory', 'lab', 'tutorial'], default: 'theory' },
  prerequisites: [String],
  enrolledStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

// ==================== Assignment Schema ====================
const submissionSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  studentName: { type: String, required: true },
  fileName: { type: String, required: true },
  fileUrl: String,
  submittedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['pending', 'graded', 'returned'], default: 'pending' },
  grade: Number,
  feedback: String,
}, { timestamps: true });

const assignmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  courseName: { type: String, required: true },
  description: { type: String, required: true },
  dueDate: { type: Date, required: true },
  totalMarks: { type: Number, required: true },
  type: { type: String, enum: ['assignment', 'quiz', 'project', 'lab'], default: 'assignment' },
  status: { type: String, enum: ['open', 'closed', 'graded'], default: 'open' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  submissions: [submissionSchema],
}, { timestamps: true });

// ==================== Exam Schema ====================
const examSchema = new mongoose.Schema({
  title: { type: String, required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  courseName: { type: String, required: true },
  type: { type: String, enum: ['midterm', 'final', 'quiz', 'assignment'], required: true },
  date: { type: Date, required: true },
  time: { type: String, required: true },
  duration: { type: Number, required: true },
  totalMarks: { type: Number, required: true },
  room: String,
  seatingPlan: String,
  status: { type: String, enum: ['scheduled', 'ongoing', 'completed', 'graded'], default: 'scheduled' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// ==================== Attendance Schema ====================
const attendanceSchema = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  status: { type: String, enum: ['present', 'absent', 'late', 'excused'], required: true },
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

attendanceSchema.index({ courseId: 1, studentId: 1, date: 1 }, { unique: true });

// ==================== Grade/Result Schema ====================
const gradeSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  courseName: String,
  semester: { type: Number, required: true },
  midtermMarks: Number,
  finalMarks: Number,
  assignmentMarks: Number,
  attendanceMarks: Number,
  totalMarks: { type: Number, required: true },
  grade: { type: String, required: true },
  gpaPoints: { type: Number, required: true },
  credits: { type: Number, required: true },
  gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// ==================== Fee Structure Schema ====================
const feeStructureSchema = new mongoose.Schema({
  program: { type: String, required: true },
  semester: { type: Number, required: true },
  tuitionFee: { type: Number, required: true },
  admissionFee: { type: Number, default: 0 },
  examFee: { type: Number, default: 0 },
  libraryFee: { type: Number, default: 0 },
  labFee: { type: Number, default: 0 },
  hostelFee: Number,
  transportFee: Number,
  otherFees: { type: Number, default: 0 },
  totalFee: { type: Number, required: true },
}, { timestamps: true });

// ==================== Fee Challan Schema ====================
/**
 * PAYMENT STATE MACHINE
 * ─────────────────────
 *   unpaid ──▶ awaiting_payment ──▶ pending_verification ──▶ paid
 *                                          │
 *                                          └──▶ failed ──▶ (retry) awaiting_payment
 *
 * NO payment gateway is integrated. The frontend can only advance a challan to
 * `pending_verification`; ONLY an authenticated accounts/admin user — or a
 * signed gateway webhook — may set `paid`. The frontend can never mark a
 * challan as paid.
 */
export const CHALLAN_STATUSES = [
  'unpaid',
  'awaiting_payment',
  'pending_verification',
  'paid',
  'failed',
  'overdue',
  'partial',
];

const feeChallanSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  studentName: String,
  semester: { type: Number, required: true },
  amount: { type: Number, required: true, min: 0 },
  dueDate: { type: Date, required: true },
  issuedDate: { type: Date, default: Date.now },
  status: { type: String, enum: CHALLAN_STATUSES, default: 'unpaid', index: true },

  paidAmount: { type: Number, default: 0, min: 0 },
  paymentMethod: String,
  /** Reference the student enters after paying (bank slip no. / gateway ref). */
  paymentReference: String,
  /** Set by the gateway webhook or by an accounts officer — never by the student. */
  transactionId: String,
  paidAt: Date,
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: Date,
  failureReason: String,

  /** Immutable audit trail of every state transition. */
  statusHistory: [
    {
      from: String,
      to: String,
      actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      actorRole: String,
      note: String,
      at: { type: Date, default: Date.now },
    },
  ],
}, { timestamps: true });

// ==================== Book Schema ====================
const bookSchema = new mongoose.Schema({
  title: { type: String, required: true },
  author: { type: String, required: true },
  isbn: { type: String, unique: true },
  category: { type: String, required: true },
  totalCopies: { type: Number, required: true },
  availableCopies: { type: Number, required: true },
  location: String,
  cover: String,
}, { timestamps: true });

// ==================== Borrowed Book Schema ====================
const borrowedBookSchema = new mongoose.Schema({
  bookId: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
  bookTitle: String,
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  studentName: String,
  issueDate: { type: Date, default: Date.now },
  dueDate: { type: Date, required: true },
  returnDate: Date,
  status: { type: String, enum: ['borrowed', 'returned', 'overdue'], default: 'borrowed' },
  fine: { type: Number, default: 0 },
}, { timestamps: true });

// ==================== Hostel Schema ====================
const hostelSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['boys', 'girls'], required: true },
  totalRooms: { type: Number, required: true },
  availableRooms: { type: Number, required: true },
  warden: String,
  contact: String,
  monthlyFee: { type: Number, required: true },
}, { timestamps: true });

// ==================== Hostel Application Schema ====================
const hostelApplicationSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  studentName: String,
  hostelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', required: true },
  roomType: { type: String, enum: ['single', 'double', 'triple'], required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'allocated'], default: 'pending' },
  appliedDate: { type: Date, default: Date.now },
  allocatedRoom: String,
}, { timestamps: true });

// ==================== Admission Application Schema ====================
const admissionApplicationSchema = new mongoose.Schema({
  applicantName: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  program: { type: String, required: true },
  previousInstitution: String,
  previousQualification: String,
  marksPercentage: { type: Number, required: true },
  status: {
    type: String,
    enum: ['submitted', 'under_review', 'shortlisted', 'merit_list', 'offered', 'confirmed', 'rejected'],
    default: 'submitted',
  },
  appliedDate: { type: Date, default: Date.now },
  documents: [String],
  meritPosition: Number,
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// ==================== Support Ticket Schema ====================
const ticketReplySchema = new mongoose.Schema({
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  authorName: { type: String, required: true },
  content: { type: String, required: true },
  isStaff: { type: Boolean, default: false },
}, { timestamps: true });

const supportTicketSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName: String,
  subject: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, enum: ['academic', 'technical', 'financial', 'administrative', 'other'], required: true },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  status: { type: String, enum: ['open', 'in_progress', 'resolved', 'closed'], default: 'open' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  replies: [ticketReplySchema],
}, { timestamps: true });

// ==================== Announcement Schema ====================
const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  author: { type: String, required: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  audience: { type: String, enum: ['all', 'students', 'teachers', 'admin', 'department'], default: 'all' },
  category: { type: String, default: 'General' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// ==================== Notification Schema ====================
const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['info', 'success', 'warning', 'error'], default: 'info' },
  category: { type: String, default: 'general' },
  link: String,
  read: { type: Boolean, default: false },
}, { timestamps: true });

// ==================== Message Schema ====================
const messageSchema = new mongoose.Schema({
  fromId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fromName: { type: String, required: true },
  fromRole: { type: String, required: true },
  toId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  toName: { type: String, required: true },
  subject: { type: String, required: true },
  content: { type: String, required: true },
  read: { type: Boolean, default: false },
}, { timestamps: true });

// ==================== Research Profile Schema ====================
const researchMilestoneSchema = new mongoose.Schema({
  title: { type: String, required: true },
  dueDate: { type: Date, required: true },
  completedDate: Date,
  status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
});

const publicationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: { type: String, enum: ['journal', 'conference', 'book_chapter'], required: true },
  venue: String,
  year: Number,
  status: { type: String, enum: ['submitted', 'under_review', 'accepted', 'published'], default: 'submitted' },
});

const researchProfileSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  supervisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  supervisorName: String,
  topic: { type: String, required: true },
  proposalStatus: { type: String, enum: ['draft', 'submitted', 'approved', 'in_progress', 'defended'], default: 'draft' },
  startDate: Date,
  expectedCompletion: Date,
  publications: [publicationSchema],
  milestones: [researchMilestoneSchema],
}, { timestamps: true });

// ==================== Calendar Event Schema ====================
const calendarEventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  date: { type: Date, required: true },
  endDate: Date,
  type: { type: String, enum: ['academic', 'exam', 'holiday', 'event', 'deadline'], required: true },
  audience: { type: String, enum: ['all', 'students', 'teachers', 'admin'], default: 'all' },
}, { timestamps: true });

// ==================== Audit Log Schema ====================
const auditLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: String,
  action: { type: String, required: true },
  resource: { type: String, required: true },
  resourceId: String,
  details: String,
  ipAddress: String,
  userAgent: String,
}, { timestamps: true });

// ==================== File Asset Schema ====================
/**
 * Metadata for every uploaded file. Bytes live on disk outside the web root;
 * this record is the ONLY way to resolve a stored file, and every download is
 * authorisation-checked against `ownerId` / `visibility`.
 */
const fileAssetSchema = new mongoose.Schema({
  /** Randomly generated on-disk name. Never derived from user input. */
  storageKey: { type: String, required: true, unique: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  sizeBytes: { type: Number, required: true },
  checksum: String,

  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  /** What this file belongs to, e.g. 'assignment-submission', 'admission-document'. */
  context: { type: String, required: true, index: true },
  contextId: { type: mongoose.Schema.Types.ObjectId },

  visibility: {
    type: String,
    enum: ['private', 'course', 'staff', 'public'],
    default: 'private',
  },
  downloadCount: { type: Number, default: 0 },
}, { timestamps: true });

fileAssetSchema.index({ context: 1, contextId: 1 });

// ==================== Create Models ====================
export const FileAsset = mongoose.model('FileAsset', fileAssetSchema);
export const User = mongoose.model('User', userSchema);
export const Student = mongoose.model('Student', studentSchema);
export const Teacher = mongoose.model('Teacher', teacherSchema);
export const Department = mongoose.model('Department', departmentSchema);
export const Program = mongoose.model('Program', programSchema);
export const Course = mongoose.model('Course', courseSchema);
export const Assignment = mongoose.model('Assignment', assignmentSchema);
export const Exam = mongoose.model('Exam', examSchema);
export const Attendance = mongoose.model('Attendance', attendanceSchema);
export const Grade = mongoose.model('Grade', gradeSchema);
export const FeeStructure = mongoose.model('FeeStructure', feeStructureSchema);
export const FeeChallan = mongoose.model('FeeChallan', feeChallanSchema);
export const Book = mongoose.model('Book', bookSchema);
export const BorrowedBook = mongoose.model('BorrowedBook', borrowedBookSchema);
export const Hostel = mongoose.model('Hostel', hostelSchema);
export const HostelApplication = mongoose.model('HostelApplication', hostelApplicationSchema);
export const AdmissionApplication = mongoose.model('AdmissionApplication', admissionApplicationSchema);
export const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);
export const Announcement = mongoose.model('Announcement', announcementSchema);
export const Notification = mongoose.model('Notification', notificationSchema);
export const Message = mongoose.model('Message', messageSchema);
export const ResearchProfile = mongoose.model('ResearchProfile', researchProfileSchema);
export const CalendarEvent = mongoose.model('CalendarEvent', calendarEventSchema);
export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
