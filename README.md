# SkillBridge

SkillBridge is a full-stack student–recruiter hiring platform built with React, Vite, Node.js, Express, and MongoDB. Students build skill profiles, upload PDF resumes, discover skill-matched opportunities, and track application statuses; recruiters publish job openings, review applicants with stored resume snapshots, and manage hiring stages.

---

## Key Features

### Students
- **Authentication & Profile:** JWT-based signup/login, profile editing (bio, college, branch, graduation year, GitHub/LinkedIn/Portfolio links, deduplicated skills), circular profile photo upload, and PDF resume upload (with magic-byte validation).
- **Job Discovery:** Public & student job browsing with debounced keyword search, location, job type, and experience level filters, URL-synced pagination, and expired-deadline indicators.
- **Skill-Based Recommendations:** Matches profile skills case-insensitively against job requirements (`GET /api/jobs/recommended`) and ranks opportunities by match percentage.
- **Applications:** One-click application with optional cover letter, duplicate-submission protection, stored resume snapshot immutability, and paginated application history.

### Recruiters
- **Controlled Onboarding:** Recruiter registration gated by a server-side `RECRUITER_SIGNUP_CODE`.
- **Job Management:** Paginated recruiter-owned job dashboard (`GET /api/jobs/mine`), sectioned create/edit job form with ISO UTC deadlines and required skills, and confirmation dialog for deletion.
- **Applicant Management:** Paginated per-job applicant table, name/skill search, status filter, candidate details drawer, resume snapshot links, and stage updates (`Applied`, `Under Review`, `Shortlisted`, `Accepted`, `Rejected`).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (`Client/`)** | React 19, Vite 8, React Router 7, CSS custom properties, Vitest, React Testing Library, MSW, ESLint |
| **Backend (`Server/`)** | Node.js (CommonJS), Express 5, Mongoose 9 / MongoDB Atlas, JWT (`jsonwebtoken`), `bcrypt`, Zod 4, Helmet, `express-rate-limit`, CORS, Multer, Cloudinary |
| **Testing & CI** | Node built-in `node:test`, Supertest, `mongodb-memory-server`, GitHub Actions (`.github/workflows/ci.yml`) |

---

## Project Structure

```text
SkillBridge/
├── Client/                 # React + Vite frontend
│   ├── src/
│   │   ├── api/            # Centralized fetch client & endpoint modules
│   │   ├── auth/           # AuthContext, token storage, ProtectedRoute, RoleRoute
│   │   ├── components/     # Layout, landing, motion, and shared UI primitives
│   │   ├── hooks/          # useReveal, useScrolled
│   │   ├── pages/          # Public, student, and recruiter pages
│   │   ├── styles/         # Design tokens, base, utilities, component & page CSS
│   │   └── utils/          # Constants, formatting, validators, focusTrap
│   └── .env.example
├── Server/                 # Express + Mongoose backend
│   ├── config/             # env validation, MongoDB connection, Cloudinary setup
│   ├── controllers/        # Auth, Job, and Application controllers
│   ├── middleware/         # JWT auth, role guard, Multer, rate limit, error handler
│   ├── models/             # User, Job, Application schemas & indexes
│   ├── routes/             # /api/auth, /api/jobs, /api/applications
│   ├── tests/              # Integration & unit tests (mongodb-memory-server)
│   ├── utils/              # fileSignature, skillMatcher
│   ├── validators/         # Zod request & pagination schemas
│   └── .env.example
├── docs/
│   ├── DEPLOYMENT.md
│   ├── frontend-audit.md
│   └── frontend-redesign-report.md
└── .github/workflows/ci.yml
```

---

## API Overview

| Group | Endpoints |
| --- | --- |
| **Health** | `GET /api/health`, `GET /` |
| **Auth** | `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/profile`, `PUT /api/auth/profile`, `PUT /api/auth/upload-resume`, `PUT /api/auth/upload-profile-picture` |
| **Jobs** | `GET /api/jobs`, `GET /api/jobs/mine`, `GET /api/jobs/recommended`, `GET /api/jobs/:id`, `POST /api/jobs`, `PUT /api/jobs/:id`, `DELETE /api/jobs/:id` |
| **Applications** | `POST /api/applications/job/:jobId`, `GET /api/applications/my`, `GET /api/applications/job/:jobId`, `PUT /api/applications/:id/status` |

---

## Local Setup

### 1. Backend (`Server/`)
```bash
cd Server
npm ci
cp .env.example .env
# Fill in MONGO_URI, JWT_SECRET, RECRUITER_SIGNUP_CODE, and CLOUDINARY_* values
npm run dev
```
The backend listens on `PORT` (default `3000`).

### 2. Frontend (`Client/`)
```bash
cd ..
cd Client
npm ci
cp .env.example .env
npm run dev
```
The Vite dev server runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:3000`.

### Environment Variables
See [`Server/.env.example`](Server/.env.example), [`Client/.env.example`](Client/.env.example), and [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for full variable descriptions and production deployment guidance.

---

## Testing & Verification Commands

### Backend (`Server/`)
```bash
npm test                     # Node test runner (isolated mongodb-memory-server)
npm audit --omit=dev         # Production dependency vulnerability check
```

### Frontend (`Client/`)
```bash
npm run lint                 # ESLint
npm test                     # Vitest + React Testing Library + MSW
npm run build                # Production Vite bundle (Client/dist/)
npm audit --omit=dev         # Production dependency vulnerability check
```

---

## Demo & Screenshots

- **Live Demo:** _Not deployed yet (placeholder)_
- **Screenshots:** _Landing, Student Dashboard, Browse Jobs, and Recruiter Workspace screenshots to be added after deployment._
