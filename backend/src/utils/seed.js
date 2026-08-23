/**
 * Database Seed Script
 * Populates the database with initial data for demo/testing
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import {
  User, Student, Teacher, Department, Program, Course, Assignment,
  Exam, Attendance, Grade, FeeStructure, FeeChallan, Book, BorrowedBook,
  Hostel, Announcement, Notification, Message, CalendarEvent, SupportTicket
} from '../models/index.js';

dotenv.config();

/**
 * SAFETY GUARD
 * ────────────
 * This script DROPS every collection. Demo fixtures must never reach a
 * production database, and the demo passwords below are deliberately weak.
 */
if (process.env.NODE_ENV === 'production' && process.env.FORCE_SEED !== 'true') {
  console.error('\n❌ Refusing to seed: NODE_ENV=production.');
  console.error('   This script deletes all data and creates weak demo passwords.');
  console.error('   Set FORCE_SEED=true only if you are absolutely certain.\n');
  process.exit(1);
}

const seed = async () => {
  try {
    console.log('🌱 Connecting to database...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/university_portal');
    console.log('✅ Connected');

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Student.deleteMany({}),
      Teacher.deleteMany({}),
      Department.deleteMany({}),
      Program.deleteMany({}),
      Course.deleteMany({}),
      Assignment.deleteMany({}),
      Exam.deleteMany({}),
      Attendance.deleteMany({}),
      Grade.deleteMany({}),
      FeeStructure.deleteMany({}),
      FeeChallan.deleteMany({}),
      Book.deleteMany({}),
      BorrowedBook.deleteMany({}),
      Hostel.deleteMany({}),
      Announcement.deleteMany({}),
      Notification.deleteMany({}),
      Message.deleteMany({}),
      CalendarEvent.deleteMany({}),
      SupportTicket.deleteMany({}),
    ]);

    // ==================== Create Users ====================
    console.log('👥 Creating users...');
    
    const admin = await User.create({
      email: 'admin@usindh.edu.pk',
      password: 'admin123',
      name: 'Akbar Ali',
      role: 'admin',
      department: 'Administration',
      designation: 'System Administrator',
      phone: '03100477555',
      address: 'Hyderabad, Sindh, Pakistan',
      avatar: 'AA',
    });

    const hod = await User.create({
      email: 'hod.cs@usindh.edu.pk',
      password: 'hod123',
      name: 'Dr. Imran Siddiqui',
      role: 'hod',
      department: 'Computer Science',
      designation: 'Head of Department',
      phone: '03001111222',
      avatar: 'IS',
    });

    const teacher1 = await User.create({
      email: 'teacher@usindh.edu.pk',
      password: 'teacher123',
      name: 'Prof. Fatima Shah',
      role: 'teacher',
      department: 'Computer Science',
      designation: 'Associate Professor',
      phone: '03001234567',
      avatar: 'FS',
    });

    const teacher2 = await User.create({
      email: 'ahmed.khan@usindh.edu.pk',
      password: 'password123',
      name: 'Dr. Ahmed Khan',
      role: 'teacher',
      department: 'Computer Science',
      designation: 'Assistant Professor',
      phone: '03002222222',
      avatar: 'AK',
    });

    const student1 = await User.create({
      email: 'student@usindh.edu.pk',
      password: 'student123',
      name: 'Ahmed Khan',
      role: 'student',
      department: 'Computer Science',
      phone: '03009876543',
      avatar: 'AK',
    });

    const student2 = await User.create({
      email: 'ali.hassan@students.usindh.edu.pk',
      password: 'password123',
      name: 'Ali Hassan',
      role: 'student',
      department: 'Computer Science',
      phone: '03001111111',
      avatar: 'AH',
    });

    const student3 = await User.create({
      email: 'fatima.khan@students.usindh.edu.pk',
      password: 'password123',
      name: 'Fatima Khan',
      role: 'student',
      department: 'Computer Science',
      phone: '03002222222',
      avatar: 'FK',
    });

    // Create officer users
    const accounts = await User.create({
      email: 'accounts@usindh.edu.pk',
      password: 'accounts123',
      name: 'Muhammad Rashid',
      role: 'accounts',
      department: 'Finance',
      designation: 'Accounts Officer',
      avatar: 'MR',
    });

    const librarian = await User.create({
      email: 'library@usindh.edu.pk',
      password: 'library123',
      name: 'Saima Baloch',
      role: 'library_officer',
      department: 'Library',
      designation: 'Chief Librarian',
      avatar: 'SB',
    });

    const examOfficer = await User.create({
      email: 'exams@usindh.edu.pk',
      password: 'exam123',
      name: 'Dr. Naveed Ahmed',
      role: 'exam_officer',
      department: 'Examination',
      designation: 'Controller of Examinations',
      avatar: 'NA',
    });

    const admissionOfficer = await User.create({
      email: 'admissions@usindh.edu.pk',
      password: 'admission123',
      name: 'Dr. Zahid Hussain',
      role: 'admission_officer',
      department: 'Admissions',
      designation: 'Director Admissions',
      avatar: 'ZH',
    });

    const hostelOfficer = await User.create({
      email: 'hostel@usindh.edu.pk',
      password: 'hostel123',
      name: 'Mr. Kamran Ali',
      role: 'hostel_officer',
      department: 'Hostel Administration',
      designation: 'Hostel Warden',
      avatar: 'KA',
    });

    const researchOfficer = await User.create({
      email: 'research@usindh.edu.pk',
      password: 'research123',
      name: 'Dr. Ayesha Memon',
      role: 'research_officer',
      department: 'Research & Development',
      designation: 'Director Research',
      avatar: 'AM',
    });

    console.log('✅ Users created');

    // ==================== Create Student Academic Profiles (2026) ====================
    // Each Student document is tied to the real User ObjectId and carries the
    // academic enrolment for the 2026 batch. Courses are linked below once
    // they exist, so we create profiles now and attach enrolments afterwards.
    console.log('🎒 Creating student academic profiles...');

    const makeProfile = (userId, program, batch, semester) => ({
      userId: userId._id,
      registrationNumber: `UOS-2026-${String(userId._id).slice(-6).toUpperCase()}`,
     rollNumber: `${program.replace(/[^A-Z]/g, '').toUpperCase()}-2026-${String(userId._id).slice(-3).toUpperCase()}`,
      program,
      batch,
      section: 'A',
      semester,
      admissionDate: new Date(2026, 0, 15),
      cgpa: 0,
      creditsCompleted: 0,
      status: 'active',
      enrolledCourses: [],
    });

    const studentProfiles = await Student.insertMany([
      makeProfile(student1, 'BS Computer Science', '2026', 3),
      makeProfile(student2, 'BS Computer Science', '2026', 3),
      makeProfile(student3, 'BS Computer Science', '2026', 3),
    ]);

    console.log('✅ Student profiles created');

    // ==================== Create Departments ====================
    console.log('🏛️  Creating departments...');
    
    const departments = await Department.insertMany([
      { name: 'Computer Science', faculty: 'Faculty of Science', headId: hod._id, headName: 'Dr. Imran Siddiqui', programs: ['BS Computer Science', 'MS Computer Science'], students: 450, teachers: 25, establishedYear: 1965 },
      { name: 'Business Administration', faculty: 'Faculty of Management Sciences', headName: 'Prof. Ali Hassan', programs: ['BBA', 'MBA'], students: 380, teachers: 22, establishedYear: 1978 },
      { name: 'Physics', faculty: 'Faculty of Science', headName: 'Dr. Sara Malik', programs: ['BS Physics'], students: 180, teachers: 15, establishedYear: 1951 },
      { name: 'English', faculty: 'Faculty of Arts', programs: ['BS English'], students: 280, teachers: 18, establishedYear: 1955 },
      { name: 'Mathematics', faculty: 'Faculty of Science', programs: ['BS Mathematics'], students: 220, teachers: 16, establishedYear: 1951 },
    ]);

    console.log('✅ Departments created');

    // ==================== Create Courses ====================
    console.log('📚 Creating courses...');
    
    const courses = await Course.insertMany([
      { name: 'Web Development', code: 'CS301', department: 'Computer Science', program: 'BS Computer Science', semester: 5, instructorId: teacher1._id, instructorName: 'Prof. Fatima Shah', students: 45, maxStudents: 50, progress: 68, description: 'Learn modern web development with HTML, CSS, JavaScript, and React', schedule: 'Mon, Wed 10:00 AM', credits: 3, rating: 4.8, room: 'Room 204', type: 'theory', enrolledStudents: [student1._id, student2._id, student3._id] },
      { name: 'Database Systems', code: 'CS302', department: 'Computer Science', program: 'BS Computer Science', semester: 5, instructorId: teacher1._id, instructorName: 'Prof. Fatima Shah', students: 38, maxStudents: 45, progress: 72, description: 'Comprehensive database design and SQL programming', schedule: 'Tue, Thu 2:00 PM', credits: 3, rating: 4.6, room: 'Lab 102', type: 'lab' },
      { name: 'Data Structures', code: 'CS201', department: 'Computer Science', program: 'BS Computer Science', semester: 3, instructorId: teacher2._id, instructorName: 'Dr. Ahmed Khan', students: 52, maxStudents: 55, progress: 85, description: 'Fundamental data structures and algorithms', schedule: 'Mon, Fri 11:00 AM', credits: 4, rating: 4.9 },
      { name: 'Operating Systems', code: 'CS303', department: 'Computer Science', program: 'BS Computer Science', semester: 5, instructorId: teacher2._id, instructorName: 'Dr. Ahmed Khan', students: 40, maxStudents: 50, progress: 55, description: 'Operating system concepts and design', schedule: 'Wed, Fri 9:00 AM', credits: 3, rating: 4.5 },
    ]);

    console.log('✅ Courses created');

    // Attach the created courses to the 2026 student profiles.
    await Student.updateOne(
      { userId: student1._id },
      { $set: { enrolledCourses: [courses[0]._id, courses[1]._id, courses[2]._id], semester: 5, cgpa: 3.83, creditsCompleted: 10 } }
    );
    await Student.updateOne(
      { userId: student2._id },
      { $set: { enrolledCourses: [courses[0]._id], semester: 3 } }
    );
    await Student.updateOne(
      { userId: student3._id },
      { $set: { enrolledCourses: [courses[0]._id], semester: 3 } }
    );

    // ==================== Create Assignments (Spring 2026) ====================
    console.log('📝 Creating assignments...');

    // Explicit 2026 semester dates — never the 2024-era hardcodes.
    const spring2026 = (month, day) => new Date(2026, month - 1, day, 12, 0, 0);

    const assignments = await Assignment.insertMany([
      { title: 'Project Phase 1', courseId: courses[0]._id, courseName: 'Web Development', description: 'Build a responsive landing page', dueDate: spring2026(3, 15), totalMarks: 100, type: 'project', status: 'open', createdBy: teacher1._id, submissions: [
        // Linked to the actual seeded student's ObjectId — never a literal '3'.
        { studentId: student1._id, studentName: student1.name, fileName: 'project_phase1.zip', status: 'graded', grade: 92, feedback: 'Excellent work!', submittedAt: spring2026(3, 10) },
      ] },
      { title: 'Lab Report 3', courseId: courses[1]._id, courseName: 'Database Systems', description: 'Write SQL queries for the given scenarios', dueDate: spring2026(3, 22), totalMarks: 50, type: 'lab', status: 'open', createdBy: teacher1._id, submissions: [
        { studentId: student1._id, studentName: student1.name, fileName: 'lab_report3.pdf', status: 'pending', submittedAt: spring2026(3, 18) },
      ] },
      { title: 'Quiz 4', courseId: courses[2]._id, courseName: 'Data Structures', description: 'Online quiz on trees and graphs', dueDate: spring2026(3, 10), totalMarks: 30, type: 'quiz', status: 'open', createdBy: teacher2._id, submissions: [] },
    ]);

    console.log('✅ Assignments created');

    // ==================== Create Exams (Spring 2026) ====================
    console.log('📋 Creating exams...');

    const exams = await Exam.insertMany([
      { title: 'Midterm Examination', courseId: courses[0]._id, courseName: 'Web Development', type: 'midterm', date: spring2026(3, 28), time: '09:00 AM', duration: 120, totalMarks: 100, room: 'Room 204', status: 'scheduled' },
      { title: 'Final Examination', courseId: courses[0]._id, courseName: 'Web Development', type: 'final', date: spring2026(6, 10), time: '09:00 AM', duration: 180, totalMarks: 100, room: 'Exam Hall A', status: 'scheduled' },
      { title: 'Midterm Examination', courseId: courses[1]._id, courseName: 'Database Systems', type: 'midterm', date: spring2026(3, 30), time: '02:00 PM', duration: 120, totalMarks: 100, room: 'Room 205', status: 'scheduled' },
    ]);

    console.log('✅ Exams created');

    // ==================== Create Grades (Spring 2026, linked to student1) ====================
    console.log('🎓 Creating grades for the seeded student...');

    // Every grade is owned by the real seeded student's ObjectId. When that
    // student signs in, the backend filters by their token id, so only their
    // own grades are returned — never a hard-coded '3'.
    await Grade.insertMany([
      { studentId: student1._id, studentName: student1.name, courseId: courses[0]._id, courseName: 'Web Development', semester: 5, midtermMarks: 42, finalMarks: 45, assignmentMarks: 28, attendanceMarks: 9, totalMarks: 87, grade: 'A', gpaPoints: 4.0, credits: 3, gradedBy: teacher1._id },
      { studentId: student1._id, studentName: student1.name, courseId: courses[1]._id, courseName: 'Database Systems', semester: 5, midtermMarks: 38, finalMarks: 40, assignmentMarks: 25, attendanceMarks: 8, totalMarks: 79, grade: 'B+', gpaPoints: 3.5, credits: 3, gradedBy: teacher1._id },
      { studentId: student1._id, studentName: student1.name, courseId: courses[2]._id, courseName: 'Data Structures', semester: 3, midtermMarks: 40, finalMarks: 43, assignmentMarks: 30, attendanceMarks: 10, totalMarks: 92, grade: 'A+', gpaPoints: 4.0, credits: 4, gradedBy: teacher2._id },
    ]);

    // ==================== Create Attendance (Spring 2026) ====================
    console.log('🗓️  Creating attendance records...');
    await Attendance.insertMany([
      { courseId: courses[0]._id, studentId: student1._id, date: spring2026(2, 2), status: 'present', markedBy: teacher1._id },
      { courseId: courses[0]._id, studentId: student1._id, date: spring2026(2, 9), status: 'present', markedBy: teacher1._id },
      { courseId: courses[0]._id, studentId: student1._id, date: spring2026(2, 16), status: 'late', markedBy: teacher1._id },
      { courseId: courses[0]._id, studentId: student1._id, date: spring2026(2, 23), status: 'present', markedBy: teacher1._id },
      { courseId: courses[1]._id, studentId: student1._id, date: spring2026(2, 3), status: 'present', markedBy: teacher1._id },
      { courseId: courses[1]._id, studentId: student1._id, date: spring2026(2, 10), status: 'present', markedBy: teacher1._id },
    ]);

    console.log('✅ Grades & attendance created');

    // ==================== Create Books ====================
    console.log('📖 Creating library books...');
    
    const books = await Book.insertMany([
      { title: 'Clean Code', author: 'Robert C. Martin', isbn: '978-0132350884', category: 'Software Engineering', totalCopies: 10, availableCopies: 7, location: 'CS-Shelf A-3' },
      { title: 'Introduction to Algorithms', author: 'Thomas H. Cormen', isbn: '978-0262033848', category: 'Computer Science', totalCopies: 8, availableCopies: 5, location: 'CS-Shelf B-2' },
      { title: 'Database System Concepts', author: 'Abraham Silberschatz', isbn: '978-0073523323', category: 'Databases', totalCopies: 12, availableCopies: 9, location: 'CS-Shelf C-1' },
      { title: 'Operating System Concepts', author: 'Abraham Silberschatz', isbn: '978-1118063330', category: 'Operating Systems', totalCopies: 6, availableCopies: 4, location: 'CS-Shelf D-2' },
    ]);

    console.log('✅ Books created');

    // ==================== Create Hostels ====================
    console.log('🏨 Creating hostels...');
    
    const hostels = await Hostel.insertMany([
      { name: 'Jinnah Hall', type: 'boys', totalRooms: 200, availableRooms: 35, warden: 'Mr. Kamran Ali', contact: '03006666777', monthlyFee: 8000 },
      { name: 'Iqbal Hall', type: 'boys', totalRooms: 180, availableRooms: 22, warden: 'Mr. Tariq Mehmood', contact: '03007777888', monthlyFee: 8000 },
      { name: 'Fatima Jinnah Hall', type: 'girls', totalRooms: 150, availableRooms: 18, warden: 'Mrs. Nadia Hussain', contact: '03008888999', monthlyFee: 8500 },
    ]);

    console.log('✅ Hostels created');

    // ==================== Create Announcements ====================
    console.log('📢 Creating announcements...');
    
    const announcements = await Announcement.insertMany([
      { title: 'Final Exam Schedule Released', content: 'The final examination schedule for Spring 2026 has been released.', author: 'Controller of Examinations', authorId: examOfficer._id, priority: 'high', audience: 'all', category: 'Examinations' },
      { title: 'Library Hours Extended', content: 'The university library will remain open until 10 PM during exam week.', author: 'Chief Librarian', authorId: librarian._id, priority: 'medium', audience: 'students', category: 'Library' },
      { title: 'Fall 2026 Admissions Open', content: 'Registration for Fall 2026 is now open. Deadline: August 31, 2026.', author: 'Director Admissions', authorId: admissionOfficer._id, priority: 'high', audience: 'all', category: 'Admissions' },
    ]);

    console.log('✅ Announcements created');

    // ==================== Create Calendar Events ====================
    console.log('📅 Creating calendar events...');
    
    const today = new Date();
    const events = await CalendarEvent.insertMany([
      { title: 'Midterm Examinations Begin', date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 10), endDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 18), type: 'exam', audience: 'students' },
      { title: 'Winter Break', date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 20), endDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 27), type: 'holiday', audience: 'all' },
      { title: 'Faculty Meeting', date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 5), type: 'event', audience: 'teachers' },
    ]);

    console.log('✅ Calendar events created');

    // ==================== Create Fee Structures ====================
    console.log('💰 Creating fee structures...');
    
    const feeStructures = await FeeStructure.insertMany([
      { program: 'BS Computer Science', semester: 1, tuitionFee: 45000, admissionFee: 10000, examFee: 3000, libraryFee: 1500, labFee: 5000, otherFees: 2500, totalFee: 67000 },
      { program: 'BS Computer Science', semester: 5, tuitionFee: 50000, admissionFee: 0, examFee: 3500, libraryFee: 1500, labFee: 5500, otherFees: 3000, totalFee: 63500 },
    ]);

    console.log('✅ Fee structures created');

    // ==================== Create Sample Notifications ====================
    console.log('🔔 Creating notifications...');
    
    await Notification.insertMany([
      { userId: student1._id, title: 'New Assignment Posted', message: 'Web Development - Project Phase 2', type: 'info', category: 'assignment', link: '/assignments' },
      { userId: student1._id, title: 'Grade Updated', message: 'Your assignment has been graded', type: 'success', category: 'grade', link: '/grades' },
      { userId: student1._id, title: 'Fee Due Reminder', message: 'Your fee is due in 5 days', type: 'warning', category: 'finance', link: '/finance' },
    ]);

    console.log('✅ Notifications created');

    // ==================== Create Sample Messages ====================
    console.log('💬 Creating messages...');
    
    await Message.insertMany([
      { fromId: teacher1._id, fromName: 'Prof. Fatima Shah', fromRole: 'teacher', toId: student1._id, toName: 'Ahmed Khan', subject: 'Assignment Feedback', content: 'Your project submission was excellent!', read: false },
      { fromId: student1._id, fromName: 'Ahmed Khan', fromRole: 'student', toId: teacher1._id, toName: 'Prof. Fatima Shah', subject: 'Question about Assignment', content: 'I have a question about the requirements.', read: true },
    ]);

    console.log('✅ Messages created');

    // ==================== Summary ====================
    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log('║   🌱 Database Seeding Complete!                          ║');
    console.log('╠═══════════════════════════════════════════════════════════╣');
    console.log('║   👥 Users:          12                                  ║');
    console.log('║   🏛️  Departments:    5                                  ║');
    console.log('║   📚 Courses:        4                                   ║');
    console.log('║   📝 Assignments:    3                                   ║');
    console.log('║   📋 Exams:          3                                   ║');
    console.log('║   📖 Books:          4                                   ║');
    console.log('║   🏨 Hostels:        3                                   ║');
    console.log('║   📢 Announcements:  3                                   ║');
    console.log('╚═══════════════════════════════════════════════════════════╝\n');

    console.log('🔑 DEMO CREDENTIALS:\n');
    console.log('   Admin:   admin@usindh.edu.pk / admin123');
    console.log('   Teacher: teacher@usindh.edu.pk / teacher123');
    console.log('   Student: student@usindh.edu.pk / student123');
    console.log('   HOD:     hod.cs@usindh.edu.pk / hod123');
    console.log('   Accounts: accounts@usindh.edu.pk / accounts123');
    console.log('   Library:  library@usindh.edu.pk / library123');
    console.log('   Exams:    exams@usindh.edu.pk / exam123');
    console.log('   Admission: admissions@usindh.edu.pk / admission123');
    console.log('   Hostel:   hostel@usindh.edu.pk / hostel123');
    console.log('   Research: research@usindh.edu.pk / research123\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
};

seed();
