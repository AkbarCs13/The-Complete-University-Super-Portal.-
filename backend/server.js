/**
 * University Super Portal - Backend API Server
 * Full-stack LMS/SIS/Finance/Admissions System
 * 
 * @author Akbar Ali
 * @license MIT
 */

import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import dotenv from 'dotenv';

import { errorHandler, notFoundHandler } from './src/middleware/errorHandler.js';
import { connectDB } from './src/config/db.js';
import authRoutes from './src/routes/auth.routes.js';
import userRoutes from './src/routes/user.routes.js';
import studentRoutes from './src/routes/student.routes.js';
import teacherRoutes from './src/routes/teacher.routes.js';
import courseRoutes from './src/routes/course.routes.js';
import assignmentRoutes from './src/routes/assignment.routes.js';
import examRoutes from './src/routes/exam.routes.js';
import attendanceRoutes from './src/routes/attendance.routes.js';
import gradeRoutes from './src/routes/grade.routes.js';
import financeRoutes from './src/routes/finance.routes.js';
import libraryRoutes from './src/routes/library.routes.js';
import hostelRoutes from './src/routes/hostel.routes.js';
import admissionRoutes from './src/routes/admission.routes.js';
import researchRoutes from './src/routes/research.routes.js';
import announcementRoutes from './src/routes/announcement.routes.js';
import notificationRoutes from './src/routes/notification.routes.js';
import messageRoutes from './src/routes/message.routes.js';
import ticketRoutes from './src/routes/ticket.routes.js';
import departmentRoutes from './src/routes/department.routes.js';
import documentRoutes from './src/routes/document.routes.js';
import dashboardRoutes from './src/routes/dashboard.routes.js';
import calendarRoutes from './src/routes/calendar.routes.js';
import uploadRoutes from './src/routes/upload.routes.js';
import aiRoutes from './src/routes/ai.routes.js';
import universityConfig from './src/config/university.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ==================== Security Middleware ====================

// Helmet - sets secure HTTP headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// Rate limiting
const isDev = (process.env.NODE_ENV || 'development') === 'development';

/**
 * Key by a stable identifier. In production this uses the client IP
 * (normalised so IPv4-mapped IPv6 and ::1 are grouped consistently).
 * In local development all traffic is the same loopback, so we key by IP
 * anyway (correct + portable) but relax the window — the two limiters below
 * are deliberately kept generous for dev and tightened in production.
 *
 * NOTE: never key by email/user here — that would allow an attacker to
 * block a victim's account by spamming their email.
 */
const ipKeyGenerator = (req) =>
  (req.ip || req.socket?.remoteAddress || 'unknown').replace(/^::ffff:/, '');

// General API limiter (all /api/* routes)
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || (isDev ? 1000 : 100),
  keyGenerator: ipKeyGenerator,
  message: {
    success: false,
    error: 'Too many requests, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Auth limiter.
 * • In development: generous (600 per 15 min) so local testing — including the
 *   refresh-on-401 + logout + login cycles — is never false-blocked, while a
 *   scripted attack still trips it.
 * • In production: strict (20 per 15 min) to throttle brute force.
 */
const authLimiter = rateLimit({
  windowMs: parseInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  max: parseInt(process.env.AUTH_RATE_LIMIT_MAX_REQUESTS, 10) || (isDev ? 600 : 20),
  keyGenerator: ipKeyGenerator,
  message: {
    success: false,
    error: 'Too many requests, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Data sanitization against NoSQL injection
app.use(mongoSanitize());

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Compression
app.use(compression());

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// ==================== Health Check ====================

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'University Super Portal API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
  });
});

app.get('/api/status', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'online',
      mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    },
  });
});

// ==================== API Routes ====================

// Apply general rate limiter to all /api routes
app.use('/api', limiter);

// Auth routes - stricter rate limit
app.use('/api/auth', authLimiter, authRoutes);

// Main resource routes
app.use('/api/users', userRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/grades', gradeRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/library', libraryRoutes);
app.use('/api/hostel', hostelRoutes);
app.use('/api/admissions', admissionRoutes);
app.use('/api/research', researchRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/files', uploadRoutes);
app.use('/api/ai', aiRoutes);

// Public, cacheable institution profile — drives university-agnostic branding.
app.get('/api/config/university', (req, res) => {
  res.json({
    success: true,
    data: {
      identity: universityConfig.identity,
      branding: universityConfig.branding,
      contact: universityConfig.contact,
      academic: universityConfig.academic,
      grading: universityConfig.grading,
      publicRegistrationEnabled: universityConfig.policies.publicRegistrationEnabled,
    },
  });
});

// ==================== Error Handling ====================

app.use(notFoundHandler);
app.use(errorHandler);

// ==================== Server Startup ====================

const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Start server
    app.listen(PORT, () => {
      console.log('\n╔═══════════════════════════════════════════════════════════╗');
      console.log('║   University Super Portal - Backend API Server           ║');
      console.log('╠═══════════════════════════════════════════════════════════╣');
      console.log(`║   🚀 Server:     http://localhost:${PORT}                  ║`);
      console.log(`║   📡 API:        http://localhost:${PORT}/api              ║`);
      console.log(`║   🏥 Health:     http://localhost:${PORT}/health           ║`);
      console.log(`║   🌍 Environment: ${process.env.NODE_ENV || 'development'}                     ║`);
      console.log(`║   📅 Time:       ${new Date().toLocaleString()}            ║`);
      console.log('╚═══════════════════════════════════════════════════════════╝\n');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('🔥 UNHANDLED REJECTION:', err.message);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('🔥 UNCAUGHT EXCEPTION:', err.message);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received. Shutting down gracefully...');
  mongoose.connection.close().then(() => {
    console.log('✅ MongoDB connection closed. Process terminated.');
    process.exit(0);
  });
});

startServer();

export default app;
