/**
 * API client for the University Super Portal backend.
 *
 * TOKEN HANDLING
 * ──────────────
 * • Access token  — short-lived, held in memory. Mirrored to sessionStorage so
 *                   a page refresh survives, but never to localStorage.
 * • Refresh token — NEVER touched by JavaScript. It lives in an HttpOnly,
 *                   SameSite cookie scoped to /api/auth and is sent
 *                   automatically by the browser on the refresh call.
 * • On a 401 the client attempts exactly one silent refresh, then replays the
 *   original request. Concurrent 401s share a single refresh promise.
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const HEALTH_URL = API_BASE_URL.replace(/\/api\/?$/, '') + '/health';

export class ApiError extends Error {
  status: number;
  isNetworkError: boolean;
  code?: string;
  fieldErrors?: { field: string; message: string }[];

  constructor(
    message: string,
    status = 0,
    opts: { code?: string; fieldErrors?: { field: string; message: string }[] } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = status === 0;
    this.code = opts.code;
    this.fieldErrors = opts.fieldErrors;
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

const buildQuery = (params?: Query) => {
  if (!params) return '';
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return entries.length ? '?' + new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString() : '';
};

class ApiClient {
  /** In-memory primary store. sessionStorage is only a reload backup. */
  private accessToken: string | null = sessionStorage.getItem('accessToken');
  private refreshPromise: Promise<boolean> | null = null;
  private onSessionExpired: (() => void) | null = null;

  setSessionExpiredHandler(fn: () => void) {
    this.onSessionExpired = fn;
  }

  hasToken() {
    return !!this.accessToken;
  }

  private setAccessToken(token: string | null) {
    this.accessToken = token;
    if (token) sessionStorage.setItem('accessToken', token);
    else sessionStorage.removeItem('accessToken');
  }

  clearSession() {
    this.setAccessToken(null);
    // Legacy cleanup: earlier builds stored a refresh token here.
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  async ping(): Promise<boolean> {
    try {
      const res = await fetch(HEALTH_URL, { signal: AbortSignal.timeout(3000) });
      return res.ok;
    } catch {
      return false;
    }
  }

  /** Exchanges the HttpOnly refresh cookie for a new access token. */
  private async attemptRefresh(): Promise<boolean> {
    if (this.refreshPromise) return this.refreshPromise;

    this.refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        });
        if (!res.ok) return false;
        const body = await res.json();
        if (body?.data?.accessToken) {
          this.setAccessToken(body.data.accessToken);
          return true;
        }
        return false;
      } catch {
        return false;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private async raw(endpoint: string, options: RequestInit): Promise<Response> {
    return fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: 'include',
      headers: {
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(this.accessToken ? { Authorization: `Bearer ${this.accessToken}` } : {}),
        ...options.headers,
      },
    });
  }

  private async request<T>(endpoint: string, options: RequestInit = {}, isRetry = false): Promise<T> {
    let res: Response;
    try {
      res = await this.raw(endpoint, options);
    } catch {
      throw new ApiError('Network request failed', 0);
    }

    if (res.status === 204) return undefined as T;

    let body: Record<string, unknown> = {};
    try {
      body = await res.json();
    } catch {
      if (!res.ok) throw new ApiError(`Request failed (${res.status})`, res.status);
    }

    if (res.status === 401 && !isRetry && !endpoint.startsWith('/auth/')) {
      const refreshed = await this.attemptRefresh();
      if (refreshed) return this.request<T>(endpoint, options, true);

      this.clearSession();
      this.onSessionExpired?.();
      throw new ApiError('Your session has expired. Please sign in again.', 401, { code: 'SESSION_EXPIRED' });
    }

    if (!res.ok) {
      throw new ApiError(String(body.error || 'Request failed'), res.status, {
        code: body.code as string | undefined,
        fieldErrors: body.errors as { field: string; message: string }[] | undefined,
      });
    }

    return body as T;
  }

  private get = <T>(p: string, q?: Query) => this.request<T>(`${p}${buildQuery(q)}`);
  private post = <T>(p: string, b?: unknown) => this.request<T>(p, { method: 'POST', body: JSON.stringify(b ?? {}) });
  private put = <T>(p: string, b?: unknown) => this.request<T>(p, { method: 'PUT', body: JSON.stringify(b ?? {}) });
  private patch = <T>(p: string, b?: unknown) => this.request<T>(p, { method: 'PATCH', body: JSON.stringify(b ?? {}) });
  private del = <T>(p: string) => this.request<T>(p, { method: 'DELETE' });

  // ── Auth ───────────────────────────────────────────────
  async login(email: string, password: string) {
    const r = await this.post<{ data: { user: Record<string, unknown>; accessToken: string } }>(
      '/auth/login', { email, password }
    );
    this.setAccessToken(r.data.accessToken);
    return r.data;
  }
  async logout() {
    try { await this.post('/auth/logout'); } catch { /* best effort */ }
    this.clearSession();
  }
  async logoutAll() {
    try { await this.post('/auth/logout-all'); } catch { /* best effort */ }
    this.clearSession();
  }
  async getMe() { return (await this.get<{ data: Record<string, unknown> }>('/auth/me')).data; }
  async updateProfile(data: unknown) { return (await this.put<{ data: Record<string, unknown> }>('/auth/profile', data)).data; }
  async changePassword(currentPassword: string, newPassword: string) {
    return this.put('/auth/change-password', { currentPassword, newPassword });
  }

  // ── Public config (university-agnostic branding) ───────
  async getUniversityConfig() {
    const res = await fetch(`${API_BASE_URL}/config/university`);
    if (!res.ok) throw new ApiError('Could not load configuration', res.status);
    return (await res.json()).data;
  }

  // ── Dashboard ──────────────────────────────────────────
  async getDashboard() { return (await this.get<{ data: Record<string, number> }>('/dashboard')).data; }

  // ── Students / Teachers / Courses ──────────────────────
  async getStudents(q?: Query) { return this.get<{ data: any[]; pagination: any }>('/students', q); }
  async getStudent(id: string) { return (await this.get<{ data: any }>(`/students/${id}`)).data; }
  async createStudent(b: unknown) { return (await this.post<{ data: any }>('/students', b)).data; }
  async updateStudent(id: string, b: unknown) { return (await this.put<{ data: any }>(`/students/${id}`, b)).data; }
  async deleteStudent(id: string) { return this.del(`/students/${id}`); }

  async getTeachers(q?: Query) { return (await this.get<{ data: any[] }>('/teachers', q)).data; }
  async createTeacher(b: unknown) { return (await this.post<{ data: any }>('/teachers', b)).data; }
  async updateTeacher(id: string, b: unknown) { return (await this.put<{ data: any }>(`/teachers/${id}`, b)).data; }
  async deleteTeacher(id: string) { return this.del(`/teachers/${id}`); }

  async getCourses(q?: Query) { return (await this.get<{ data: any[] }>('/courses', q)).data; }
  async createCourse(b: unknown) { return (await this.post<{ data: any }>('/courses', b)).data; }
  async updateCourse(id: string, b: unknown) { return (await this.put<{ data: any }>(`/courses/${id}`, b)).data; }
  async deleteCourse(id: string) { return this.del(`/courses/${id}`); }
  async enrollInCourse(id: string) { return this.post(`/courses/${id}/enroll`); }

  // ── Assignments ────────────────────────────────────────
  async getAssignments(q?: Query) { return (await this.get<{ data: any[] }>('/assignments', q)).data; }
  async createAssignment(b: unknown) { return (await this.post<{ data: any }>('/assignments', b)).data; }
  async submitAssignment(id: string, b: unknown) { return this.post(`/assignments/${id}/submit`, b); }
  async gradeSubmission(aId: string, sId: string, grade: number, feedback: string) {
    return this.post(`/assignments/${aId}/grade/${sId}`, { grade, feedback });
  }

  // ── Files ──────────────────────────────────────────────
  async uploadFile(file: File, context: string, contextId?: string) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('context', context);
    if (contextId) fd.append('contextId', contextId);
    const r = await this.request<{ data: { id: string; originalName: string; downloadUrl: string } }>(
      '/files', { method: 'POST', body: fd }
    );
    return r.data;
  }
  async downloadFile(id: string, filename: string) {
    const res = await this.raw(`/files/${id}`, { method: 'GET' });
    if (!res.ok) throw new ApiError('Download failed', res.status);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── Exams / Attendance / Grades ────────────────────────
  async getExams(q?: Query) { return (await this.get<{ data: any[] }>('/exams', q)).data; }
  async createExam(b: unknown) { return (await this.post<{ data: any }>('/exams', b)).data; }
  async getAttendance(q?: Query) { return (await this.get<{ data: any[] }>('/attendance', q)).data; }
  async markAttendance(courseId: string, studentId: string, date: string, status: string) {
    return this.post('/attendance', { courseId, studentId, date, status });
  }
  async getGrades(q?: Query) { return (await this.get<{ data: any[] }>('/grades', q)).data; }
  async submitGrade(b: unknown) { return (await this.post<{ data: any }>('/grades', b)).data; }
  async getTranscript(studentId: string) { return (await this.get<{ data: any }>(`/grades/transcript/${studentId}`)).data; }

  // ── Finance (state machine — no client-side "paid") ────
  async getMyChallans() { return (await this.get<{ data: any[] }>('/finance/challans/my')).data; }
  async getFeeStructures() { return (await this.get<{ data: any[] }>('/finance/structures')).data; }
  async initiatePayment(id: string, paymentMethod: string) {
    return (await this.post<{ data: any }>(`/finance/challans/${id}/initiate`, { paymentMethod })).data;
  }
  async declarePayment(id: string, paymentReference: string) {
    return (await this.post<{ data: any }>(`/finance/challans/${id}/declare`, { paymentReference })).data;
  }
  async verifyPayment(id: string, body: { approved: boolean; amountReceived?: number; reason?: string }) {
    return (await this.post<{ data: any }>(`/finance/challans/${id}/verify`, body)).data;
  }

  // ── Library / Hostel / Admissions / Research ───────────
  async getBooks(q?: Query) { return (await this.get<{ data: any[] }>('/library/books', q)).data; }
  async borrowBook(id: string) { return this.post(`/library/books/${id}/borrow`); }
  async returnBook(id: string) { return this.post(`/library/borrowed/${id}/return`); }
  async getMyBorrowedBooks() { return (await this.get<{ data: any[] }>('/library/borrowed/my')).data; }

  async getHostels() { return (await this.get<{ data: any[] }>('/hostel/hostels')).data; }
  async getMyHostelApplications() { return (await this.get<{ data: any[] }>('/hostel/applications/my')).data; }
  async applyHostel(hostelId: string, roomType: string) { return this.post('/hostel/applications', { hostelId, roomType }); }

  async getAdmissions(q?: Query) { return (await this.get<{ data: any[] }>('/admissions', q)).data; }
  async updateAdmission(id: string, b: unknown) { return (await this.put<{ data: any }>(`/admissions/${id}`, b)).data; }
  async getMyResearchProfile() { return (await this.get<{ data: any }>('/research/profiles/my')).data; }

  // ── Communication ──────────────────────────────────────
  async getAnnouncements() { return (await this.get<{ data: any[] }>('/announcements')).data; }
  async createAnnouncement(b: unknown) { return (await this.post<{ data: any }>('/announcements', b)).data; }
  async getNotifications() { return (await this.get<{ data: any[] }>('/notifications')).data; }
  async markNotificationRead(id: string) { return this.patch(`/notifications/${id}/read`); }
  async markAllNotificationsRead() { return this.patch('/notifications/mark-all-read'); }
  async getInbox() { return (await this.get<{ data: any[] }>('/messages/inbox')).data; }
  async getSent() { return (await this.get<{ data: any[] }>('/messages/sent')).data; }
  async sendMessage(b: unknown) { return this.post('/messages', b); }
  async markMessageRead(id: string) { return this.patch(`/messages/${id}/read`); }
  async getMyTickets() { return (await this.get<{ data: any[] }>('/tickets/my')).data; }
  async createTicket(b: unknown) { return (await this.post<{ data: any }>('/tickets', b)).data; }
  async addTicketReply(id: string, content: string) { return this.post(`/tickets/${id}/replies`, { content }); }
  async updateTicketStatus(id: string, status: string) { return this.patch(`/tickets/${id}/status`, { status }); }

  // ── Misc ───────────────────────────────────────────────
  async getMyDocuments() { return (await this.get<{ data: any[] }>('/documents/my')).data; }
  async getDepartments() { return (await this.get<{ data: any[] }>('/departments')).data; }
  async getCalendarEvents() { return (await this.get<{ data: any[] }>('/calendar')).data; }

  // ── PDF documents (real server-generated PDFs) ─────────
  /** Downloads a PDF from the API as a file, returning the response blob. */
  private async downloadPdf(endpoint: string, fallbackName: string): Promise<Blob> {
    const res = await this.raw(endpoint, { method: 'GET' });
    if (!res.ok) {
      let msg = 'Download failed';
      try {
        const body = await res.json();
        msg = String(body?.error || msg);
      } catch { /* keep default */ }
      throw new ApiError(msg, res.status);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fallbackName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return blob;
  }
  async downloadRollSlip(examId: string) {
    return this.downloadPdf(`/documents/roll-slip/${examId}`, `RollNumberSlip_${examId}.pdf`);
  }
  async downloadSemesterResult(semester: number) {
    return this.downloadPdf(`/documents/semester-result/${semester}`, `SemesterResult_S${semester}.pdf`);
  }
  async downloadTranscript() {
    return this.downloadPdf('/documents/transcript-pdf', 'Transcript.pdf');
  }
  async downloadFeeReceipt(challanId: string) {
    return this.downloadPdf(`/documents/fee-receipt-pdf/${challanId}`, `FeeReceipt_${challanId}.pdf`);
  }
  async downloadEnrollmentCertificate() {
    return this.downloadPdf('/documents/enrollment-certificate-pdf', 'Enrollment_Certificate.pdf');
  }

  // ── AI assistant ───────────────────────────────────────
  async askAI(question: string) {
    return (await this.post<{ data: { answer: string; mode: string; scope: string } }>('/ai/ask', { question })).data;
  }
  async getAIStatus() {
    return (await this.get<{ data: { enabled: boolean; provider: string; isRealModel: boolean } }>('/ai/status')).data;
  }
}

export const api = new ApiClient();
export default api;
