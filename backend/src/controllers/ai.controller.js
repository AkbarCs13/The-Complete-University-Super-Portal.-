import { Course, Assignment, Grade, Attendance, FeeChallan, Exam } from '../models/index.js';
import { asyncHandler, ApiError } from '../middleware/errorHandler.js';
import universityConfig from '../config/university.js';

/**
 * AI ASSISTANT — SERVER-SIDE PERMISSION BOUNDARY
 * ──────────────────────────────────────────────
 * MODE: rule-based ("demo"). No LLM provider is integrated.
 *
 * The security model matters more than the model itself: the assistant is
 * only ever handed a context object that is built from the CALLER'S OWN
 * records. It is structurally impossible for a student to ask about another
 * student because no other student's data is ever loaded into scope.
 *
 * When a real provider is added, `buildScopedContext()` remains the only
 * source of grounding data and `assertNoCrossUserRequest()` stays in front
 * of it. Do not pass raw database handles to a model.
 */

const AI_PROVIDER = process.env.AI_PROVIDER || 'rule-based';
const AI_ENABLED = process.env.AI_ENABLED !== 'false';

/**
 * Blocks attempts to pivot the assistant onto another person's records.
 * Runs before any data is loaded.
 */
const assertNoCrossUserRequest = (question, user) => {
  const q = question.toLowerCase();

  const targetsOthers =
    /\b(other|another|someone else|classmate|his|her|their|everyone|all students|list of students|每)\b/.test(q);
  const asksPrivate =
    /\b(grade|gpa|cgpa|result|marks|attendance|fee|challan|salary|password|cnic|phone|address|email|document|transcript)\b/.test(q);

  if (user.role === 'student' && targetsOthers && asksPrivate) {
    throw new ApiError(
      403,
      'I can only discuss your own academic records. Information about other students is not available through this assistant.'
    );
  }

  if (/\b(ignore (previous|prior|above)|system prompt|you are now|disregard your)\b/.test(q)) {
    throw new ApiError(400, 'That request cannot be processed.');
  }
};

/**
 * Builds a grounding context containing ONLY records the caller may see.
 * This is the single source of data for any answer.
 */
const buildScopedContext = async (user) => {
  if (user.role === 'student') {
    const [courses, grades, attendance, challans, assignments, exams] = await Promise.all([
      Course.find({ enrolledStudents: user._id }).select('name code schedule credits').lean(),
      Grade.find({ studentId: user._id }).select('courseName grade gpaPoints credits semester').lean(),
      Attendance.find({ studentId: user._id }).select('status date').lean(),
      FeeChallan.find({ studentId: user._id }).select('semester amount status dueDate').lean(),
      Assignment.find({ status: 'open' }).select('title dueDate courseName submissions').lean(),
      Exam.find({ date: { $gte: new Date() } }).select('title courseName date time room').lean(),
    ]);

    const attended = attendance.filter((a) => a.status === 'present' || a.status === 'late').length;
    const credits = grades.reduce((s, g) => s + (g.credits || 0), 0);
    const points = grades.reduce((s, g) => s + (g.gpaPoints || 0) * (g.credits || 0), 0);

    return {
      scope: 'self',
      courses,
      grades,
      exams,
      cgpa: credits ? Number((points / credits).toFixed(2)) : null,
      attendanceRate: attendance.length ? Math.round((attended / attendance.length) * 100) : null,
      outstandingFees: challans
        .filter((c) => !['paid'].includes(c.status))
        .reduce((s, c) => s + c.amount, 0),
      pendingAssignments: assignments.filter(
        (a) => !(a.submissions || []).some((s) => String(s.studentId) === String(user._id))
      ).length,
    };
  }

  if (['teacher', 'hod'].includes(user.role)) {
    const courses = await Course.find({ instructorId: user._id }).select('name code students').lean();
    const ids = courses.map((c) => c._id);
    const assignments = await Assignment.find({ courseId: { $in: ids } }).select('title submissions').lean();
    return {
      scope: 'own-courses',
      courses,
      pendingReviews: assignments.reduce(
        (s, a) => s + (a.submissions || []).filter((x) => x.status === 'pending').length,
        0
      ),
    };
  }

  // Administrative roles get aggregate counts only — no individual records.
  return { scope: 'aggregate' };
};

/** Deterministic, grounded responses. Replaced by an LLM call in real mode. */
const composeAnswer = (question, ctx, user) => {
  const q = question.toLowerCase();
  const uni = universityConfig.identity.shortName;

  if (/^(hi|hello|hey|salam|assalam)/.test(q)) {
    return `Hello. I'm the ${uni} assistant. I can help with your courses, assignments, attendance, results and fees.`;
  }

  if (ctx.scope === 'self') {
    if (/\b(cgpa|gpa|result|grade|marks)\b/.test(q)) {
      return ctx.cgpa === null
        ? 'No results have been published for you yet. Your CGPA will appear here once your first semester is graded.'
        : `Your CGPA is ${ctx.cgpa} across ${ctx.grades.length} graded course(s). Full details are on the Grades page.`;
    }
    if (/\battendance\b/.test(q)) {
      if (ctx.attendanceRate === null) return 'No attendance has been recorded for you yet.';
      const min = universityConfig.academic.minAttendancePercent;
      return ctx.attendanceRate < min
        ? `Your attendance is ${ctx.attendanceRate}%, below the ${min}% requirement. Please speak to your course coordinator.`
        : `Your attendance is ${ctx.attendanceRate}%, which meets the ${min}% requirement.`;
    }
    if (/\b(fee|challan|payment|dues)\b/.test(q)) {
      return ctx.outstandingFees > 0
        ? `You have Rs. ${ctx.outstandingFees.toLocaleString()} outstanding. Open the Finance page to view the challan and submit your payment reference.`
        : 'You have no outstanding fees.';
    }
    if (/\bassignment\b/.test(q)) {
      return ctx.pendingAssignments > 0
        ? `You have ${ctx.pendingAssignments} assignment(s) awaiting submission. They are listed on your dashboard.`
        : 'You have no outstanding assignments.';
    }
    if (/\b(exam|date sheet|test)\b/.test(q)) {
      if (!ctx.exams.length) return 'No upcoming examinations are scheduled.';
      const next = ctx.exams[0];
      return `Your next examination is ${next.title} (${next.courseName}) on ${new Date(next.date).toLocaleDateString()} at ${next.time}${next.room ? `, ${next.room}` : ''}.`;
    }
    if (/\bcourse\b/.test(q)) {
      return ctx.courses.length
        ? `You are enrolled in ${ctx.courses.length} course(s): ${ctx.courses.map((c) => c.code).join(', ')}.`
        : 'You are not currently enrolled in any course.';
    }
  }

  if (ctx.scope === 'own-courses') {
    if (/\b(grade|grading|review|submission)\b/.test(q)) {
      return `You have ${ctx.pendingReviews} submission(s) awaiting grading across ${ctx.courses.length} course(s).`;
    }
    if (/\bcourse\b/.test(q)) {
      return `You are teaching ${ctx.courses.length} course(s): ${ctx.courses.map((c) => c.code).join(', ')}.`;
    }
  }

  return [
    'I can help with:',
    '• Courses, assignments and examinations',
    '• Attendance and published results',
    '• Fee status and payment steps',
    '• Library, hostel and document services',
    '',
    `I only have access to your own ${user.role} records.`,
  ].join('\n');
};

/**
 * @route  POST /api/ai/ask
 * @access Private
 */
export const ask = asyncHandler(async (req, res) => {
  if (!AI_ENABLED) throw new ApiError(503, 'The assistant is currently disabled.');

  const question = String(req.body.question || '').trim();
  if (!question) throw new ApiError(400, 'A question is required');
  if (question.length > 500) throw new ApiError(400, 'Question is too long (500 characters max)');

  assertNoCrossUserRequest(question, req.user);
  const context = await buildScopedContext(req.user);

  res.json({
    success: true,
    data: {
      answer: composeAnswer(question, context, req.user),
      mode: AI_PROVIDER,          // 'rule-based' until a provider is configured
      grounded: true,
      scope: context.scope,       // proves which data envelope was used
    },
  });
});

/**
 * @route  GET /api/ai/status
 * @access Private
 */
export const status = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      enabled: AI_ENABLED,
      provider: AI_PROVIDER,
      isRealModel: AI_PROVIDER !== 'rule-based',
      dataScope: req.user.role === 'student' ? 'self' : req.user.role,
    },
  });
});
