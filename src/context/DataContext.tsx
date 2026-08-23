import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import api, { ApiError } from '@/services/api';
import { useAuth } from './AuthContext';
import type {
  Student, Teacher, Course, Assignment, Message, Announcement, AttendanceRecord,
  Exam, Result, FeeStructure, FeeChallan, Book, BorrowedBook, Hostel,
  HostelApplication, AdmissionApplication, SupportTicket, Department,
  Notification, Toast, CalendarEvent, ResearchProfile,
} from '@/types';

interface DataContextType {
  // Collections (server-owned)
  students: Student[];
  teachers: Teacher[];
  courses: Course[];
  assignments: Assignment[];
  messages: Message[];
  sentMessages: Message[];
  announcements: Announcement[];
  attendance: AttendanceRecord[];
  exams: Exam[];
  results: Result[];
  feeStructures: FeeStructure[];
  feeChallans: FeeChallan[];
  books: Book[];
  borrowedBooks: BorrowedBook[];
  hostels: Hostel[];
  hostelApplications: HostelApplication[];
  admissionApplications: AdmissionApplication[];
  supportTickets: SupportTicket[];
  departments: Department[];
  notifications: Notification[];
  calendarEvents: CalendarEvent[];
  researchProfiles: ResearchProfile[];
  toasts: Toast[];

  // Async status
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;

  // Mutations — every one hits the backend
  addStudent: (s: Partial<Student>) => Promise<boolean>;
  updateStudent: (id: string, s: Partial<Student>) => Promise<boolean>;
  deleteStudent: (id: string) => Promise<boolean>;
  addTeacher: (t: Partial<Teacher>) => Promise<boolean>;
  updateTeacher: (id: string, t: Partial<Teacher>) => Promise<boolean>;
  deleteTeacher: (id: string) => Promise<boolean>;
  addCourse: (c: Partial<Course>) => Promise<boolean>;
  updateCourse: (id: string, c: Partial<Course>) => Promise<boolean>;
  deleteCourse: (id: string) => Promise<boolean>;
  enrollInCourse: (courseId: string) => Promise<boolean>;
  addAssignment: (a: Partial<Assignment>) => Promise<boolean>;
  submitAssignment: (assignmentId: string, payload: { fileName: string; comments?: string }) => Promise<boolean>;
  gradeSubmission: (assignmentId: string, submissionId: string, grade: number, feedback: string) => Promise<boolean>;
  addExam: (e: Partial<Exam>) => Promise<boolean>;
  markAttendance: (r: { courseId: string; studentId: string; date: string; status: string }) => Promise<boolean>;
  submitGrade: (g: Record<string, unknown>) => Promise<boolean>;
  /** Step 1: student signals intent to pay. Cannot settle the challan. */
  initiatePayment: (id: string, method: string) => Promise<boolean>;
  /** Step 2: student submits a bank reference for staff verification. */
  declarePayment: (id: string, reference: string) => Promise<boolean>;
  /** Step 3: accounts/admin only — the sole path to status = 'paid'. */
  verifyPayment: (id: string, approved: boolean, amountReceived?: number, reason?: string) => Promise<boolean>;
  borrowBook: (bookId: string) => Promise<boolean>;
  returnBook: (borrowId: string) => Promise<boolean>;
  applyHostel: (hostelId: string, roomType: string) => Promise<boolean>;
  updateAdmissionApplication: (id: string, data: Record<string, unknown>) => Promise<boolean>;
  sendMessage: (m: { toId: string; toName: string; subject: string; content: string }) => Promise<boolean>;
  markMessageRead: (id: string) => Promise<void>;
  addAnnouncement: (a: Partial<Announcement>) => Promise<boolean>;
  addTicket: (t: Record<string, unknown>) => Promise<boolean>;
  addTicketReply: (ticketId: string, content: string) => Promise<boolean>;
  updateTicketStatus: (id: string, status: string) => Promise<boolean>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  showToast: (message: string, type: Toast['type']) => void;
  removeToast: (id: string) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

const STAFF = ['admin', 'hod', 'teacher', 'accounts', 'library_officer', 'exam_officer', 'admission_officer', 'hostel_officer', 'research_officer'];

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, demoMode } = useAuth();

  const [state, setState] = useState({
    students: [] as Student[],
    teachers: [] as Teacher[],
    courses: [] as Course[],
    assignments: [] as Assignment[],
    messages: [] as Message[],
    sentMessages: [] as Message[],
    announcements: [] as Announcement[],
    attendance: [] as AttendanceRecord[],
    exams: [] as Exam[],
    results: [] as Result[],
    feeStructures: [] as FeeStructure[],
    feeChallans: [] as FeeChallan[],
    books: [] as Book[],
    borrowedBooks: [] as BorrowedBook[],
    hostels: [] as Hostel[],
    hostelApplications: [] as HostelApplication[],
    admissionApplications: [] as AdmissionApplication[],
    supportTickets: [] as SupportTicket[],
    departments: [] as Department[],
    notifications: [] as Notification[],
    calendarEvents: [] as CalendarEvent[],
    researchProfiles: [] as ResearchProfile[],
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: Toast['type']) => {
    const id = Math.random().toString(36).slice(2, 11);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /** Resolve a promise but never reject — permission errors just yield []. */
  const safe = <T,>(p: Promise<T>, fallback: T): Promise<T> => p.catch(() => fallback);

  const refresh = useCallback(async () => {
    if (!isAuthenticated || demoMode) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const isStaff = user ? STAFF.includes(user.role) : false;

      const [
        courses, assignments, exams, announcements, notifications, inbox, sent,
        tickets, departments, calendarEvents, books, borrowedBooks, hostels,
        hostelApplications, feeChallans, feeStructures, attendance, results,
        students, teachers, admissions, research,
      ] = await Promise.all([
        safe(api.getCourses(), []),
        safe(api.getAssignments(), []),
        safe(api.getExams(), []),
        safe(api.getAnnouncements(), []),
        safe(api.getNotifications(), []),
        safe(api.getInbox(), []),
        safe(api.getSent(), []),
        safe(api.getMyTickets(), []),
        safe(api.getDepartments(), []),
        safe(api.getCalendarEvents(), []),
        safe(api.getBooks(), []),
        safe(api.getMyBorrowedBooks(), []),
        safe(api.getHostels(), []),
        safe(api.getMyHostelApplications(), []),
        safe(api.getMyChallans(), []),
        safe(api.getFeeStructures(), []),
        safe(api.getAttendance(), []),
        safe(api.getGrades(), []),
        isStaff ? safe(api.getStudents().then((r) => r.data), []) : Promise.resolve([]),
        isStaff ? safe(api.getTeachers(), []) : Promise.resolve([]),
        user && ['admin', 'admission_officer'].includes(user.role) ? safe(api.getAdmissions(), []) : Promise.resolve([]),
        safe(api.getMyResearchProfile(), null),
      ]);

      setState({
        courses, assignments, exams, announcements, notifications,
        messages: inbox, sentMessages: sent, supportTickets: tickets,
        departments, calendarEvents, books, borrowedBooks, hostels,
        hostelApplications, feeChallans, feeStructures, attendance,
        results, students, teachers,
        admissionApplications: admissions,
        researchProfiles: research ? [research] : [],
      });
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.isNetworkError ? 'Cannot reach the server.' : apiErr?.message || 'Failed to load portal data.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, demoMode, user]);

  useEffect(() => { void refresh(); }, [refresh]);

  /** Run a mutation, surface a toast, then refresh from the server. */
  const run = useCallback(
    async (fn: () => Promise<unknown>, successMsg: string): Promise<boolean> => {
      if (demoMode) {
        showToast('Demo mode is read-only. Start the backend to save changes.', 'warning');
        return false;
      }
      try {
        await fn();
        showToast(successMsg, 'success');
        await refresh();
        return true;
      } catch (err) {
        const apiErr = err as ApiError;
        showToast(
          apiErr?.isNetworkError ? 'Cannot reach the server.' : apiErr?.message || 'Operation failed.',
          'error'
        );
        return false;
      }
    },
    [demoMode, refresh, showToast]
  );

  const value: DataContextType = {
    ...state,
    toasts,
    loading,
    error,
    refresh,

    addStudent: (s) => run(() => api.createStudent(s), 'Student created'),
    updateStudent: (id, s) => run(() => api.updateStudent(id, s), 'Student updated'),
    deleteStudent: (id) => run(() => api.deleteStudent(id), 'Student deleted'),
    addTeacher: (t) => run(() => api.createTeacher(t), 'Teacher created'),
    updateTeacher: (id, t) => run(() => api.updateTeacher(id, t), 'Teacher updated'),
    deleteTeacher: (id) => run(() => api.deleteTeacher(id), 'Teacher deleted'),
    addCourse: (c) => run(() => api.createCourse(c), 'Course created'),
    updateCourse: (id, c) => run(() => api.updateCourse(id, c), 'Course updated'),
    deleteCourse: (id) => run(() => api.deleteCourse(id), 'Course deleted'),
    enrollInCourse: (id) => run(() => api.enrollInCourse(id), 'Enrolled in course'),
    addAssignment: (a) => run(() => api.createAssignment(a), 'Assignment created'),
    submitAssignment: (id, payload) => run(() => api.submitAssignment(id, payload), 'Assignment submitted'),
    gradeSubmission: (aId, sId, grade, feedback) =>
      run(() => api.gradeSubmission(aId, sId, grade, feedback), 'Submission graded'),
    addExam: (e) => run(() => api.createExam(e), 'Exam scheduled'),
    markAttendance: (r) => run(() => api.markAttendance(r.courseId, r.studentId, r.date, r.status), 'Attendance marked'),
    submitGrade: (g) => run(() => api.submitGrade(g), 'Grade recorded'),
    initiatePayment: (id, method) => run(() => api.initiatePayment(id, method), 'Payment initiated'),
    declarePayment: (id, reference) =>
      run(() => api.declarePayment(id, reference), 'Submitted for verification by the accounts office'),
    verifyPayment: (id, approved, amountReceived, reason) =>
      run(
        () => api.verifyPayment(id, { approved, amountReceived, reason }),
        approved ? 'Payment verified' : 'Payment rejected'
      ),
    borrowBook: (id) => run(() => api.borrowBook(id), 'Book borrowed'),
    returnBook: (id) => run(() => api.returnBook(id), 'Book returned'),
    applyHostel: (hostelId, roomType) => run(() => api.applyHostel(hostelId, roomType), 'Application submitted'),
    updateAdmissionApplication: (id, data) => run(() => api.updateAdmission(id, data), 'Application updated'),
    sendMessage: (m) => run(() => api.sendMessage(m), 'Message sent'),
    addAnnouncement: (a) => run(() => api.createAnnouncement(a), 'Announcement posted'),
    addTicket: (t) => run(() => api.createTicket(t), 'Ticket created'),
    addTicketReply: (id, content) => run(() => api.addTicketReply(id, content), 'Reply sent'),
    updateTicketStatus: (id, status) => run(() => api.updateTicketStatus(id, status), 'Status updated'),

    markMessageRead: async (id) => {
      if (demoMode) return;
      try {
        await api.markMessageRead(id);
        setState((s) => ({ ...s, messages: s.messages.map((m) => (m.id === id ? { ...m, read: true } : m)) }));
      } catch { /* non-blocking */ }
    },
    markNotificationRead: async (id) => {
      if (demoMode) return;
      try {
        await api.markNotificationRead(id);
        setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
      } catch { /* non-blocking */ }
    },
    markAllNotificationsRead: async () => {
      if (demoMode) return;
      try {
        await api.markAllNotificationsRead();
        setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
      } catch { /* non-blocking */ }
    },

    showToast,
    removeToast,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
