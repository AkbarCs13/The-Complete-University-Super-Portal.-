# 🎓 University Super Portal

A **complete full-stack university digital ecosystem** combining LMS, Student Information System, Finance, Admissions, Library, Hostel, Research, and AI Assistant — all in one modern platform.

**Developed by:** Akbar Ali 💎 — Front-End & Full-Stack JavaScript Developer  
**Contact:** akberr44@gmail.com | 03100477555 | Hyderabad, Sindh, Pakistan

---

## 🌟 Overview

This is a **production-grade, full-stack university portal** featuring:

- **Node.js + Express** backend with MongoDB
- **React 19 + TypeScript + Vite** frontend
- **JWT authentication** with refresh tokens
- **Role-based access control (RBAC)** with 10 user roles
- **10+ portal modules** (Student, Faculty, Admin, Finance, Library, Hostel, Exams, Admissions, Research, etc.)
- **AI Academic Assistant** built into the UI
- **Command Palette (⌘K)** for fast navigation
- **PWA-ready** with SEO optimization
- **University-agnostic** architecture (works for any university)

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (React)                      │
│  React 19 + TypeScript + Vite + Tailwind CSS            │
│  Components, Contexts, Services                         │
│  Port: 5173 (default)                                   │
└──────────────────┬──────────────────────────────────────┘
                   │ HTTP/REST (JSON)
                   │ JWT Bearer Token
┌──────────────────▼──────────────────────────────────────┐
│                    BACKEND (Express)                     │
│  Node.js + Express.js                                   │
│  Controllers, Routes, Middleware                        │
│  JWT Auth, RBAC, Validation, Error Handling             │
│  Port: 5000 (default)                                   │
└──────────────────┬──────────────────────────────────────┘
                   │ Mongoose ODM
┌──────────────────▼──────────────────────────────────────┐
│                  DATABASE (MongoDB)                      │
│  Users, Students, Teachers, Courses, Assignments,       │
│  Exams, Grades, Fees, Books, Hostels, etc.              │
└─────────────────────────────────────────────────────────┘
```

---

## 📦 Tech Stack

### Backend
- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **Database:** MongoDB (local or Atlas)
- **ODM:** Mongoose
- **Authentication:** JWT + bcrypt
- **Security:** Helmet, CORS, express-rate-limit, express-mongo-sanitize
- **Validation:** express-validator
- **File Upload:** multer
- **Email:** nodemailer (optional)

### Frontend
- **Framework:** React 19
- **Language:** TypeScript
- **Build Tool:** Vite
- **Styling:** Tailwind CSS 4
- **Charts:** Recharts
- **Icons:** Lucide React
- **Utilities:** clsx, tailwind-merge

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 18+ ([Download](https://nodejs.org/))
- **MongoDB** 6+ (either local install or MongoDB Atlas)
- **npm** or **yarn**

### 1. Clone / Download the Project

```bash
# If using git
git clone <repository-url>
cd university-super-portal

# OR download the ZIP and extract
```

### 2. Install Dependencies

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
# From project root (frontend is already configured)
npm install
```

### 3. Configure Environment

**Backend (.env):**
```bash
cd backend
cp .env.example .env
# Edit .env with your settings
```

Edit `backend/.env`:
```env
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/university_portal
JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars
JWT_REFRESH_SECRET=your-refresh-secret-change-in-production
```

**Frontend (.env):**
Create `.env` in project root:
```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Start MongoDB

**Option A: Local MongoDB**
```bash
# macOS (with Homebrew)
brew services start mongodb-community

# Windows (with service)
net start MongoDB

# Linux
sudo systemctl start mongod
```

**Option B: MongoDB Atlas (Cloud)**
1. Create free account at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Create cluster and database user
3. Update `MONGODB_URI` in `backend/.env`:
   ```
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/university_portal
   ```

### 5. Seed the Database

```bash
cd backend
npm run seed
```

This populates the database with:
- 12 users (one for each role + additional teachers/students)
- 5 departments
- 4 courses
- 3 assignments
- 3 exams
- 4 books
- 3 hostels
- 3 announcements
- Sample notifications, messages, calendar events

### 6. Run the Application

**Start Backend (Terminal 1):**
```bash
cd backend
npm run dev    # or: npm start
```

Backend runs at: **http://localhost:5000**

**Start Frontend (Terminal 2):**
```bash
npm run dev    # from project root
```

Frontend runs at: **http://localhost:5173**

---

## 🔑 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@usindh.edu.pk | admin123 |
| **HOD** | hod.cs@usindh.edu.pk | hod123 |
| **Teacher** | teacher@usindh.edu.pk | teacher123 |
| **Student** | student@usindh.edu.pk | student123 |
| **Accounts** | accounts@usindh.edu.pk | accounts123 |
| **Library** | library@usindh.edu.pk | library123 |
| **Exams** | exams@usindh.edu.pk | exam123 |
| **Admissions** | admissions@usindh.edu.pk | admission123 |
| **Hostel** | hostel@usindh.edu.pk | hostel123 |
| **Research** | research@usindh.edu.pk | research123 |

---

## 🌐 API Endpoints

All endpoints are prefixed with `/api` and require JWT authentication (except auth routes).

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user
- `POST /api/auth/refresh-token` - Refresh access token
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/change-password` - Change password

### Users & Roles
- `GET /api/users` - Get all users (admin/hod)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user
- `PATCH /api/users/:id/toggle-status` - Activate/deactivate

### Students
- `GET /api/students` - Get all students
- `GET /api/students/:id` - Get student by ID
- `POST /api/students` - Create student (admin)
- `PUT /api/students/:id` - Update student
- `DELETE /api/students/:id` - Delete student
- `POST /api/students/:id/enroll` - Enroll in course

### Courses
- `GET /api/courses` - Get all courses
- `POST /api/courses` - Create course (admin)
- `PUT /api/courses/:id` - Update course
- `DELETE /api/courses/:id` - Delete course
- `POST /api/courses/:id/enroll` - Enroll in course

### Assignments
- `GET /api/assignments` - Get all assignments
- `POST /api/assignments` - Create assignment (teacher)
- `POST /api/assignments/:id/submit` - Submit assignment (student)
- `POST /api/assignments/:id/grade/:submissionId` - Grade submission (teacher)

### Exams, Attendance, Grades, Finance, Library, Hostel, Admissions, Research, Announcements, Notifications, Messages, Tickets, Departments, Documents, Calendar

See backend routes documentation for complete API reference.

---

## 🎨 Frontend Features

### 10 Portal Modules
1. **Student Portal** - Dashboard, courses, assignments, grades, attendance, finance, library, hostel, documents
2. **Faculty Portal** - Course management, grading, attendance, assignments, analytics
3. **Admin Portal** - Full system management with RBAC
4. **HOD Portal** - Department management, faculty oversight
5. **Accounts Portal** - Fee management, challans, receipts
6. **Library Portal** - Book catalog, borrow/return
7. **Exam Portal** - Exam scheduling, date sheets, results
8. **Admission Portal** - Applications, merit lists
9. **Hostel Portal** - Room allocation, applications
10. **Research Portal** - Research profiles, milestones, publications

### Smart Features
- 🤖 **AI Academic Assistant** - Context-aware chatbot
- ⌘ **Command Palette (⌘K)** - Keyboard-driven navigation
- 🔍 **Global Search** - Search across all modules
- 📅 **Academic Calendar** - Events and schedules
- 🎫 **Support Tickets** - Help center with conversations
- 📄 **Document Center** - Download official documents
- 🔔 **Notifications** - Real-time alerts

### UI/UX
- 🌓 **Dark/Light Mode** with persistence
- 📱 **Fully Responsive** (mobile-first)
- ✨ **Glassmorphism Design**
- 🎭 **Smooth Animations**
- 🖼️ **Profile Photo Upload**
- 🍞 **Toast Notifications**
- ⚡ **Loading States & Skeletons**

---

## 🔒 Security Features

- ✅ **JWT Authentication** with access + refresh tokens
- ✅ **bcrypt** password hashing (12 rounds)
- ✅ **Role-Based Access Control** with granular permissions
- ✅ **Input Validation** using express-validator
- ✅ **NoSQL Injection Protection** using mongo-sanitize
- ✅ **XSS Protection** using helmet
- ✅ **Rate Limiting** (100 requests/15min, 20 auth attempts/15min)
- ✅ **CORS Protection** with configurable origin
- ✅ **HttpOnly Cookies** for token storage
- ✅ **Protected Routes** with middleware
- ✅ **Audit Logging** (via AuditLog model)

---

## 📝 Scripts

### Backend
```bash
npm start       # Run in production mode
npm run dev     # Run in development with auto-reload
npm run seed    # Seed database with demo data
```

### Frontend
```bash
npm run dev     # Start development server
npm run build   # Build for production
npm run preview # Preview production build
```

---

## 📂 Project Structure

```
university-super-portal/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js           # MongoDB connection
│   │   │   └── index.js        # App configuration
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── user.controller.js
│   │   │   ├── student.controller.js
│   │   │   ├── teacher.controller.js
│   │   │   ├── course.controller.js
│   │   │   ├── assignment.controller.js
│   │   │   └── index.js        # Other controllers
│   │   ├── middleware/
│   │   │   ├── auth.js         # JWT + RBAC
│   │   │   ├── errorHandler.js
│   │   │   └── validate.js
│   │   ├── models/
│   │   │   └── index.js        # All MongoDB schemas
│   │   ├── routes/
│   │   │   └── *.routes.js     # 22 route files
│   │   └── utils/
│   │       └── seed.js         # Database seeder
│   ├── server.js               # Entry point
│   ├── package.json
│   ├── .env.example
│   └── .gitignore
├── src/                        # Frontend source
│   ├── components/
│   │   ├── pages/              # All page components
│   │   ├── layout/             # Navbar, Sidebar
│   │   ├── dashboard/          # Role dashboards
│   │   ├── ui/                 # Reusable UI components
│   │   ├── CommandPalette.tsx  # ⌘K search
│   │   ├── AIAssistant.tsx     # AI chatbot
│   │   └── ProtectedRoute.tsx
│   ├── context/                # React Contexts
│   │   ├── AuthContext.tsx
│   │   ├── DataContext.tsx
│   │   ├── ThemeContext.tsx
│   │   └── UniversityConfigContext.tsx
│   ├── services/
│   │   └── api.ts              # API client
│   ├── types/
│   │   └── index.ts
│   ├── utils/
│   │   └── cn.ts
│   ├── App.tsx
│   └── main.tsx
├── public/
│   ├── manifest.json           # PWA manifest
│   └── robots.txt
├── index.html                  # SEO meta tags
├── package.json
└── README.md
```

---

## 🧪 Testing the Full Stack

### 1. Verify Backend is Running
```bash
curl http://localhost:5000/health
```
Expected response:
```json
{
  "success": true,
  "message": "University Super Portal API is running",
  ...
}
```

### 2. Test Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@usindh.edu.pk","password":"admin123"}'
```

### 3. Test Protected Endpoint
```bash
curl http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer <your-token>"
```

### 4. Open Frontend
Visit **http://localhost:5173** and login with any demo credentials.

---

## 🔄 Frontend/Backend Integration

The frontend has **two modes**:

1. **Backend Mode** (when `http://localhost:5000` is reachable):
   - Real API calls for all CRUD operations
   - Real JWT authentication
   - Data persists in MongoDB

2. **Mock Mode** (fallback when backend is unavailable):
   - Uses in-memory mock data
   - Mock authentication with hardcoded credentials
   - Changes don't persist

The frontend **automatically detects** backend availability and switches modes seamlessly.

---

## 🚢 Deployment

### Backend (Production)
```bash
cd backend
npm install --production
NODE_ENV=production node server.js
```

Recommended deployment:
- **Railway** / **Render** / **Heroku** (Node.js hosting)
- **MongoDB Atlas** (free cloud database)

### Frontend (Production)
```bash
npm run build
# Deploy dist/ folder to:
# - Vercel
# - Netlify
# - GitHub Pages
# - Any static hosting
```

---

## 🤝 Contributing

This project demonstrates enterprise-level full-stack development skills:
- Full-Stack JavaScript Development
- Secure Authentication & Authorization
- REST API Design
- Database Optimization
- Modern UI/UX Engineering
- Scalable MVC Architecture
- Enterprise Application Development

---

## 📄 License

MIT License - Developed by Akbar Ali 💎

---

## 🙏 Acknowledgments

Built as a demonstration of modern full-stack web development capabilities, inspired by the needs of university digital transformation.

---

**Built with ❤️ by Akbar Ali** 💎  
Hyderabad, Sindh, Pakistan

🔗 [LinkedIn](https://www.linkedin.com/in/akbar-ali-632705338/) | [GitHub](https://github.com/AkbarCs13)
