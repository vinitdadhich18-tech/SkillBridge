# SkillBridge Frontend Architecture & Codebase Audit (Phase 1)

This audit documents the existing `Client/` React + Vite frontend before implementing the Phase 1–7 redesign in `prompts/frontend/frontend_prompt.md`.

**Baseline before Phase 1 changes:**
- `npm run lint`: Passed (`0` errors)
- `npm test`: `48` passed (`10` test files)
- `npm run build`: Passed (`dist/index.html`, `dist/assets/index-DBC3Dbze.js`)

---

## 1. File Tree (`Client/src/`)
- **Entry & Root:** `main.jsx`, `App.jsx`, `routes.jsx`
- **API Layer (`src/api/`):** `client.js`, `auth.js`, `jobs.js`, `applications.js`
- **Auth (`src/auth/`):** `AuthContext.jsx`, `useAuth.js`, `tokenStorage.js`, `ProtectedRoute.jsx`, `RoleRoute.jsx`
- **Components (`src/components/`):** `Navbar.jsx`, `RouteManager.jsx`, `ErrorBoundary.jsx`, `Button.jsx`, `FormField.jsx`, `TagInput.jsx`, `FileUpload.jsx`, `JobCard.jsx`, `ApplyForm.jsx`, `ApplicantCard.jsx`, `StatusBadge.jsx`, `StatusSelect.jsx`, `Pagination.jsx`, `ConfirmDialog.jsx`, `EmptyState.jsx`, `ErrorMessage.jsx`, `Spinner.jsx`
- **Pages (`src/pages/`):**
  - Public: `Landing.jsx`, `Login.jsx`, `Signup.jsx`, `Jobs.jsx`, `JobDetail.jsx`, `NotFound.jsx`
  - Student (`src/pages/student/`): `Dashboard.jsx`, `Profile.jsx`, `Recommended.jsx`, `Applications.jsx`
  - Recruiter (`src/pages/recruiter/`): `Dashboard.jsx`, `JobForm.jsx`, `Applicants.jsx`
- **Styles & Utils:** `src/styles/index.css`, `src/utils/constants.js`, `src/utils/format.js`, `src/utils/validators.js`, `src/test/setup.js`

---

## 2. Routes & Guards (`src/routes.jsx`)
- **Public routes:** `/` (`Landing`), `/login` (`Login`), `/signup` (`Signup`), `/jobs` (`Jobs`), `/jobs/:id` (`JobDetail`), `*` (`NotFound`).
- **Protected (`ProtectedRoute`) + Student (`RoleRoute role="student"`):**
  - `/student` (`StudentDashboard`), `/student/jobs` (`Jobs`), `/student/jobs/:id` (`JobDetail`), `/student/recommended` (`Recommended`), `/student/applications` (`StudentApplications`), `/student/profile` (`StudentProfile`).
- **Protected (`ProtectedRoute`) + Recruiter (`RoleRoute role="recruiter"`):**
  - `/recruiter` (`RecruiterDashboard`), `/recruiter/jobs/new` (`JobForm`), `/recruiter/jobs/:id/edit` (`JobForm`), `/recruiter/jobs/:jobId/applicants` (`Applicants`).
- **Redirects:** Unauthenticated access to protected routes redirects to `/login`; authenticated login/signup redirects students to `/student` and recruiters to `/recruiter`.

---

## 3. Authentication (`src/auth/`, `src/api/client.js`)
- **Token storage:** `localStorage` under key `"skillbridge_token"` (`tokenStorage.js`).
- **Request attachment:** `client.js` attaches `Authorization: Bearer <token>` on every request when a token exists.
- **Session restore:** `AuthContext.jsx` calls `GET /api/auth/profile` on mount if a token is stored and normalizes `user.id = rawUser.id || rawUser._id`.
- **401 & Logout:** Non-login/signup `401` responses clear `skillbridge_token` and invoke `handleSessionExpired()`, navigating to `/login?expired=1`. `logout()` clears token and state, and `Navbar` navigates to `/login`.

---

## 4. API Client & Contracts (`src/api/`)
- **Base URL:** `import.meta.env.VITE_API_BASE_URL || "/api"` (Vite dev proxy forwards `/api` to `http://localhost:3000`).
- **Auth (`src/api/auth.js`):**
  - `POST /auth/signup` (`{ name, email, password, role?, recruiterCode? }`) → `{ success, token, user }`
  - `POST /auth/login` (`{ email, password }`) → `{ success, token, user }`
  - `GET /auth/profile` → `{ success, user }`
  - `PUT /auth/profile` → `{ success, message, user }`
  - `PUT /auth/upload-resume` (`FormData` field `"resume"`) → `{ success, message, user }`
  - `PUT /auth/upload-profile-picture` (`FormData` field `"profilePicture"`) → `{ success, message, user }`
- **Jobs (`src/api/jobs.js`):**
  - `GET /jobs` (query: `search`, `location`, `jobType`, `experienceLevel`, `page`, `limit`) → `{ success, count, pagination, filters, jobs }`
  - `GET /jobs/mine` (query: `page`, `limit`) → `{ success, count, pagination, jobs }`
  - `GET /jobs/:id` → `{ success, job }`
  - `GET /jobs/recommended` → `{ success, count, userSkills, jobs }` (HTTP `400` if student has no skills)
  - `POST /jobs`, `PUT /jobs/:id`, `DELETE /jobs/:id`
- **Applications (`src/api/applications.js`):**
  - `POST /applications/job/:jobId` (`{ coverLetter }`) → `{ success, message, application }`
  - `GET /applications/my` (query: `page`, `limit`) → `{ success, count, pagination, applications }`
  - `GET /applications/job/:jobId` (query: `page`, `limit`) → `{ success, count, pagination, applications }`
  - `PUT /applications/:id/status` (`{ status }`) → `{ success, message, application }`

---

## 5. Forms & Validation
- Forms: `Login`, `Signup` (includes conditional `recruiterCode` when `role === "recruiter"`), `StudentProfile` (8 editable fields + `TagInput` for skills), `ApplyForm` (`coverLetter`), `JobForm` (create/edit with `requirements` & `skillsRequired`).
- Client-side validation runs before submission; server Zod/API errors render via `FormField` (`role="alert"`) or inline alert banners (`ErrorMessage`).

---

## 6. Uploads (`src/components/FileUpload.jsx`, `src/pages/student/Profile.jsx`)
- **Resume:** `FormData` field `"resume"`, `application/pdf`, max `2 MB` (client + server Multer + server magic-byte check).
- **Profile picture:** `FormData` field `"profilePicture"`, `image/jpeg | image/jpg | image/png`, max `5 MB` (client + server Multer + server magic-byte check).
- Because `client.js` uses `fetch` (no upload progress events), upload UI shows an indeterminate uploading/disabled state rather than synthetic progress percentages.

---

## 7. CSS Architecture (`src/styles/index.css`)
- Single global stylesheet (`562` lines) imported in `src/main.jsx`.
- Defines `:root` custom properties (`--color-bg`, `--color-surface`, `--color-text`, `--color-muted`, `--color-primary`, `--color-danger`, `--color-border`, `--radius-md`, `--space-*`).
- Uses semantic class names (`.container`, `.site-header`, `.navbar-inner`, `.page-card`, `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.badge`, `.status-*`, `.jobs-list`, `.pagination-bar`, etc.) with mobile-first `@media (min-width: 720px)` breakpoints.

---

## 8. Tests & Tooling (`Client/package.json`)
- React `^19.3.1`, React Router DOM `^7.18.7`, Vite `^8.4.0`.
- Test stack: Vitest `^5.1.2`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `msw ^3.0.10`.
- Linting: ESLint `^10.16.0` (`npm run lint`).
- Current suite: `10` test files, `48` passing tests.

---

## 9. Feature Inventory ("Must Still Work")
- **Public:** Landing CTAs, Browse Jobs (`search`, `location`, `jobType`, `experienceLevel`, URL-synced filters, pagination, expired indicator), Job Detail, Login, Signup (student & recruiter code).
- **Student:** Dashboard (7-section completeness calculation & quick links), Profile (edit fields, skills tags, PDF resume & image upload), Recommended jobs (`matchPercentage`, no-skills prompt), Apply with cover letter (resume-required guard, duplicate handling), Application History (`job: null` orphan handling, resume snapshot link, pagination).
- **Recruiter:** Dashboard (`GET /api/jobs/mine` paginated, open/expired badge, delete with `ConfirmDialog`), Create/Edit Job (ISO `Z` deadline, skills/requirements), Applicants (status filter, expandable cover letter, resume snapshot link, status update with rollback on error, pagination).

---

## 10. Gaps vs. Redesign Prompt
1. **Unimplemented UI features in backend (omit cleanly, do not fabricate):**
   - No per-job applicant count on `GET /api/jobs/mine` and no `/recent-applicants` endpoint.
   - No `status` query parameter on `GET /api/applications/job/:jobId` (filtering is client-side on the current page).
   - No dedicated `/forbidden` or `/settings` pages (`RoleRoute` redirects unauthorized users; `*` renders `NotFound`).
2. **Auth & URL handoffs to add in later phases:**
   - `Signup.jsx` does not yet preselect `role` from `?role=student|recruiter` (Phase 3).
   - `Landing.jsx` does not yet include hero search wiring to `/jobs?search=...` (Phase 2).
