export type UserRole = 
  | 'admin' 
  | 'hod' 
  | 'teacher' 
  | 'student'
  | 'accounts'
  | 'library_officer'
  | 'exam_officer'
  | 'admission_officer'
  | 'hostel_officer'
  | 'research_officer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  avatarUrl?: string;
  department?: string;
  phone?: string;
  address?: string;
  designation?: string;
}

export interface UniversityConfig {
  name: string;
  shortName: string;
  tagline: string;
  logo: string;
  primaryColor: string;
  secondaryColor: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  establishedYear: number;
  currentAcademicYear: string;
  currentSemester: 'Spring' | 'Summer' | 'Fall' | 'Winter';
}

export interface Department {
  id: string;
  name: string;
  faculty: string;
  head: string;
  hodId?: string;
  programs: string[];
  students: number;
  teachers: number;
  establishedYear: number;
}

export interface Program {
  id: string;
  name: string;
  department: string;
  degree: 'BS' | 'MS' | 'PhD' | 'Associate';
  duration: number;
  totalCredits: number;
  semesters: number;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  department: string;
  program?: string;
  batch?: string;
  section?: string;
  rollNumber: string;
  registrationNumber?: string;
  status: 'active' | 'inactive' | 'pending' | 'graduated' | 'suspended';
  enrolledCourses: string[];
  gpa: number;
  cgpa?: number;
  semester?: number;
  creditsCompleted?: number;
  admissionDate?: string;
  avatar: string;
  phone?: string;
  cnic?: string;
  fatherName?: string;
  dateOfBirth?: string;
  address?: string;
  bloodGroup?: string;
  hostel?: string;
  scholarship?: string;
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  courses: string[];
  avatar: string;
  qualifications?: string[];
  researchInterests?: string[];
  phone?: string;
  office?: string;
  joinedDate?: string;
  /** Account role — the backend returns full User objects. */
  role?: UserRole;
}

export interface Course {
  id: string;
  name: string;
  code: string;
  department: string;
  program?: string;
  semester?: number;
  instructorId: string;
  instructorName: string;
  students: number;
  maxStudents: number;
  progress: number;
  description: string;
  schedule: string;
  credits: number;
  rating: number;
  room?: string;
  type?: 'theory' | 'lab' | 'tutorial';
  prerequisites?: string[];
}

export interface Assignment {
  id: string;
  title: string;
  courseId: string;
  courseName: string;
  description: string;
  dueDate: string;
  totalMarks: number;
  status: 'open' | 'closed' | 'graded';
  type?: 'assignment' | 'quiz' | 'project' | 'lab';
  submissions: Submission[];
}

export interface Submission {
  id: string;
  studentId: string;
  studentName: string;
  assignmentId: string;
  submittedAt: string;
  fileName: string;
  status: 'pending' | 'graded' | 'returned';
  grade?: number;
  feedback?: string;
}

export interface Message {
  id: string;
  fromId: string;
  fromName: string;
  fromRole: string;
  toId: string;
  toName: string;
  subject: string;
  content: string;
  timestamp: string;
  read: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  author: string;
  timestamp: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  audience?: 'all' | 'students' | 'teachers' | 'admin' | 'department';
  category?: string;
}

export interface AttendanceRecord {
  id: string;
  courseId: string;
  studentId: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
}

export interface Exam {
  id: string;
  title: string;
  courseId: string;
  courseName: string;
  type: 'midterm' | 'final' | 'quiz' | 'assignment';
  date: string;
  time: string;
  duration: number;
  totalMarks: number;
  room?: string;
  seatingPlan?: string;
  status: 'scheduled' | 'ongoing' | 'completed' | 'graded';
}

export interface Result {
  id: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseName: string;
  semester: number;
  midtermMarks?: number;
  finalMarks?: number;
  assignmentMarks?: number;
  attendanceMarks?: number;
  totalMarks: number;
  grade: string;
  gpaPoints: number;
  credits: number;
}

export interface FeeStructure {
  id: string;
  program: string;
  semester: number;
  tuitionFee: number;
  admissionFee: number;
  examFee: number;
  libraryFee: number;
  labFee: number;
  hostelFee?: number;
  transportFee?: number;
  otherFees: number;
  totalFee: number;
}

/** Mirrors the backend payment state machine. */
export type ChallanStatus =
  | 'unpaid'
  | 'awaiting_payment'
  | 'pending_verification'
  | 'paid'
  | 'failed'
  | 'overdue'
  | 'partial';

export interface FeeChallan {
  id: string;
  studentId: string;
  studentName: string;
  semester: number;
  amount: number;
  dueDate: string;
  issuedDate: string;
  status: ChallanStatus;
  paidAmount?: number;
  paymentMethod?: string;
  /** Bank slip / gateway reference supplied by the student. */
  paymentReference?: string;
  /** Set only after staff or gateway verification. */
  transactionId?: string;
  paidAt?: string;
  verifiedAt?: string;
  failureReason?: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  totalCopies: number;
  availableCopies: number;
  location: string;
  cover?: string;
}

export interface BorrowedBook {
  id: string;
  bookId: string;
  bookTitle: string;
  studentId: string;
  studentName: string;
  issueDate: string;
  dueDate: string;
  returnDate?: string;
  status: 'borrowed' | 'returned' | 'overdue';
  fine?: number;
}

export interface Hostel {
  id: string;
  name: string;
  type: 'boys' | 'girls';
  totalRooms: number;
  availableRooms: number;
  warden: string;
  contact: string;
  monthlyFee: number;
}

export interface HostelApplication {
  id: string;
  studentId: string;
  studentName: string;
  hostelId: string;
  roomType: 'single' | 'double' | 'triple';
  status: 'pending' | 'approved' | 'rejected' | 'allocated';
  appliedDate: string;
  allocatedRoom?: string;
}

export interface AdmissionApplication {
  id: string;
  applicantName: string;
  email: string;
  phone: string;
  program: string;
  previousInstitution: string;
  previousQualification: string;
  marksPercentage: number;
  status: 'submitted' | 'under_review' | 'shortlisted' | 'merit_list' | 'offered' | 'confirmed' | 'rejected';
  appliedDate: string;
  documents: string[];
  meritPosition?: number;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  subject: string;
  description: string;
  category: 'academic' | 'technical' | 'financial' | 'administrative' | 'other';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  createdAt: string;
  updatedAt: string;
  assignedTo?: string;
  replies: TicketReply[];
}

export interface TicketReply {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  timestamp: string;
  isStaff: boolean;
}

export interface ResearchProfile {
  id: string;
  studentId: string;
  supervisorId: string;
  supervisorName: string;
  topic: string;
  proposalStatus: 'draft' | 'submitted' | 'approved' | 'in_progress' | 'defended';
  startDate: string;
  expectedCompletion: string;
  publications: Publication[];
  milestones: ResearchMilestone[];
}

export interface Publication {
  id: string;
  title: string;
  type: 'journal' | 'conference' | 'book_chapter';
  venue: string;
  year: number;
  status: 'submitted' | 'under_review' | 'accepted' | 'published';
}

export interface ResearchMilestone {
  id: string;
  title: string;
  dueDate: string;
  completedDate?: string;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  category: string;
  timestamp: string;
  read: boolean;
  link?: string;
}

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  resource: string;
  resourceId?: string;
  timestamp: string;
  details?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  date: string;
  endDate?: string;
  type: 'academic' | 'exam' | 'holiday' | 'event' | 'deadline';
  audience: 'all' | 'students' | 'teachers' | 'admin';
}
