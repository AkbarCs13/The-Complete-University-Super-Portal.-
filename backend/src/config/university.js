/**
 * University-agnostic configuration.
 *
 * Every institution-specific value lives here and is driven by environment
 * variables. The University of Sindh values below are DEMO DEFAULTS only —
 * deploying for another institution requires no code changes.
 */

const csv = (value, fallback = []) =>
  value ? value.split(',').map((s) => s.trim()).filter(Boolean) : fallback;

export const universityConfig = {
  identity: {
    name: process.env.UNIVERSITY_NAME || 'University of Sindh',
    shortName: process.env.UNIVERSITY_SHORT_NAME || 'UoS',
    tagline: process.env.UNIVERSITY_TAGLINE || 'Excellence in Education',
    logoUrl: process.env.UNIVERSITY_LOGO_URL || '',
    establishedYear: parseInt(process.env.UNIVERSITY_ESTABLISHED, 10) || 1947,
    websiteUrl: process.env.UNIVERSITY_WEBSITE || 'https://university-super-portal.example.edu',
  },

  branding: {
    primaryColor: process.env.UNIVERSITY_PRIMARY_COLOR || '#2563eb',
    secondaryColor: process.env.UNIVERSITY_SECONDARY_COLOR || '#6366f1',
  },

  contact: {
    email: process.env.UNIVERSITY_EMAIL || 'info@usindh.edu.pk',
    admissionsEmail: process.env.UNIVERSITY_ADMISSIONS_EMAIL || 'admissions@usindh.edu.pk',
    phone: process.env.UNIVERSITY_PHONE || '+92-22-9213181',
    addressLine: process.env.UNIVERSITY_ADDRESS || 'Allama I. I. Kazi Campus',
    city: process.env.UNIVERSITY_CITY || 'Jamshoro',
    region: process.env.UNIVERSITY_REGION || 'Sindh',
    postalCode: process.env.UNIVERSITY_POSTAL_CODE || '76080',
    country: process.env.UNIVERSITY_COUNTRY || 'PK',
  },

  academic: {
    currentYear: process.env.ACADEMIC_YEAR || '2026-2027',
    currentSemester: process.env.ACADEMIC_SEMESTER || 'Fall',
    semestersPerYear: parseInt(process.env.SEMESTERS_PER_YEAR, 10) || 2,
    faculties: csv(process.env.UNIVERSITY_FACULTIES, [
      'Faculty of Science',
      'Faculty of Arts',
      'Faculty of Management Sciences',
      'Faculty of Engineering',
    ]),
    /** Attendance below this percentage blocks exam eligibility. */
    minAttendancePercent: parseInt(process.env.MIN_ATTENDANCE_PERCENT, 10) || 75,
  },

  /** Grading scale — replace wholesale for a different institution. */
  grading: {
    scale: parseFloat(process.env.GPA_SCALE) || 4.0,
    bands: [
      { min: 90, grade: 'A+', points: 4.0 },
      { min: 85, grade: 'A', points: 4.0 },
      { min: 80, grade: 'A-', points: 3.7 },
      { min: 75, grade: 'B+', points: 3.3 },
      { min: 70, grade: 'B', points: 3.0 },
      { min: 65, grade: 'B-', points: 2.7 },
      { min: 60, grade: 'C+', points: 2.3 },
      { min: 55, grade: 'C', points: 2.0 },
      { min: 50, grade: 'C-', points: 1.7 },
      { min: 0, grade: 'F', points: 0.0 },
    ],
  },

  policies: {
    /** Public self-registration. Off by default: enrolment is university-controlled. */
    publicRegistrationEnabled: process.env.PUBLIC_REGISTRATION_ENABLED === 'true',
    /** The ONLY role a public registration may ever create. */
    publicRegistrationRole: 'student',
    libraryLoanDays: parseInt(process.env.LIBRARY_LOAN_DAYS, 10) || 14,
    libraryFinePerDay: parseInt(process.env.LIBRARY_FINE_PER_DAY, 10) || 10,
    libraryMaxLoans: parseInt(process.env.LIBRARY_MAX_LOANS, 10) || 3,
  },
};

/** Resolve a percentage to a grade band using the configured scale. */
export const resolveGrade = (percentage) => {
  const band = universityConfig.grading.bands.find((b) => percentage >= b.min);
  return band || universityConfig.grading.bands[universityConfig.grading.bands.length - 1];
};

export default universityConfig;
