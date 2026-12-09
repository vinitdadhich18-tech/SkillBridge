# SkillBridge Deployment & Production Readiness Guide

This document summarizes the build/start commands, environment variables, security controls, and deployment checklist for SkillBridge (`Server/` and `Client/`).

## 1. Build & Start Commands

### Backend (`Server/`)
- Install production dependencies:
  ```bash
  cd Server && npm ci --omit=dev
  ```
- Start server:
  ```bash
  cd Server && npm start
  ```
- Run syntax checks and automated tests (with dev dependencies):
  ```bash
  cd Server && npm ci && npm test
  ```

### Frontend (`Client/`)
- Install dependencies:
  ```bash
  cd Client && npm ci
  ```
- Production build (outputs static assets to `Client/dist/`):
  ```bash
  cd Client && npm run build
  ```
- Run lint and automated tests:
  ```bash
  cd Client && npm run lint && npm test
  ```

## 2. Environment Variables

### Backend (`Server/.env.example`)
| Variable | Required | Default / Notes |
| --- | --- | --- |
| `MONGO_URI` | **Yes** | MongoDB Atlas connection string (`mongodb+srv://...`). Startup exits if missing or unreachable. |
| `JWT_SECRET` | **Yes** | Long random secret used to sign/verify HS256 JWTs. |
| `NODE_ENV` | Recommended | Set to `production` in deployed environments. |
| `PORT` | Optional | Defaults to `3000`. |
| `CORS_ORIGIN` | **Required in prod** | Comma-separated allowed frontend origins (e.g. `https://app.example.com`). Empty in production blocks cross-origin browser requests; never use `*` with credentials. |
| `TRUST_PROXY` | Recommended in prod | Set to `1` behind a single reverse proxy (Render, Railway, Nginx) so `express-rate-limit` uses the real client IP; defaults to `false` locally. |
| `RECRUITER_SIGNUP_CODE` | Optional (for onboarding) | Shared invite code for `role: "recruiter"` signup. If unset, recruiter signup returns `403`. |
| `CLOUDINARY_CLOUD_NAME` | For uploads | Cloudinary cloud name. Startup logs a warning if omitted; uploads fail until set. |
| `CLOUDINARY_API_KEY` | For uploads | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | For uploads | Cloudinary API secret. |

### Frontend (`Client/.env.example`)
| Variable | Required | Notes |
| --- | --- | --- |
| `VITE_API_BASE_URL` | **Yes in prod** | Full backend API base URL including `/api` (e.g. `https://api.example.com/api`). Locally uses `/api` via Vite proxy. |

## 3. Production Security & Operational Safeguards
- **Health check:** `GET /api/health` returns `200 { "success": true, "status": "ok" }` without exposing environment, database, or process internals.
- **HTTP security headers:** `helmet` is enabled globally with `crossOriginResourcePolicy: "cross-origin"`.
- **Auth rate limiting:** `POST /api/auth/signup` and `POST /api/auth/login` are rate-limited (`20` requests per 15 minutes per IP) returning `429` JSON.
- **Upload safety:** Multer enforces `2 MB` PDF resume and `5 MB` JPG/JPEG/PNG profile-picture limits; `Server/utils/fileSignature.js` validates magic bytes (`%PDF-`, PNG, JPEG) before Cloudinary upload; temporary files in `Server/uploads/` are unlinked on both success and failure.
- **Error handling:** Unknown routes return `404` JSON; malformed JSON, CastError, Multer, and validation errors return structured `4xx` JSON; unexpected errors return `500 Internal Server Error` without stack traces.

## 4. Pre-Deployment Checklist
1. Confirm `Server/.env` and `Client/.env` are not tracked by Git (`git ls-files`).
2. Configure all required production environment variables (`MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production`, `CORS_ORIGIN`, `TRUST_PROXY=1`, `RECRUITER_SIGNUP_CODE`, `CLOUDINARY_*`, `VITE_API_BASE_URL`).
3. Verify `npm audit --omit=dev` in `Server/` reports `0` vulnerabilities.
4. Run `GET /api/health` and `GET /api/jobs` after deployment to verify startup, MongoDB Atlas connectivity, and CORS headers.
