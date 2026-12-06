# MITAOE Student Management

A responsive college administration dashboard backed by an Express REST API, Neon Postgres, and private Vercel Blob storage. Student records and dashboard aggregates come from Postgres; profile images are stored privately in Blob. There is no local-storage or hardcoded-record fallback.

## Requirements

- Node.js 20 or newer and npm
- A Neon Postgres database (the Vercel project is already connected to one)
- Vercel Blob for private profile-image storage (the Vercel project is already connected to one)

## Run locally

1. Install packages: `npm install`
2. Link this checkout to the Vercel project: `vercel link --yes --team bhushan-5f6d --project student-management-bhushan`.
3. Pull Development environment variables into the ignored `.env.local` file: `vercel env pull .env.local --environment development`. This supplies `DATABASE_URL` and local Blob OIDC credentials. Do not commit this file.
4. Optional demo records: `npm run seed`. The seed script creates/updates four departments and 12 example student records; it does not delete existing records.
5. Start the server: `npm run dev` (auto-reload) or `npm start`.
6. Open `http://localhost:5000`. The health endpoint is `http://localhost:5000/api/health`.

If `DATABASE_URL` cannot be reached, the web interface still starts and `/api/health` reports HTTP 503. Data requests return an error response; records are never mocked or stored only in the browser. The SQL schema is initialized automatically on the first API request.

## Features

- Dashboard totals and department, year, gender and monthly-admission charts aggregated from Postgres.
- Student create, profile, edit and confirmed delete flows; unique generated student IDs; optional profile images stored in private Blob.
- Live debounced name/email/ID search, department/semester/year/status filters, sorting, pagination and CSV export.
- Department and course management, attendance summaries and reports.
- Server-side field validation, duplicate handling, UUID validation, rate limiting, Helmet and CORS allow-listing.
- Responsive layouts, loading/empty/error states, and operation toasts.

## REST API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | API and Postgres readiness |
| GET | `/api/students` | List, search and filter; `q`, `department`, `semester`, `academicYear`, `status`, `sort`, `order`, `page`, `limit` |
| GET | `/api/students/search?q=...` | Search name, email or generated student ID |
| GET | `/api/students/stats` | Live dashboard totals and chart aggregates |
| POST | `/api/students` | Create student |
| GET | `/api/students/:id` | Read student profile |
| PUT | `/api/students/:id` | Update student |
| DELETE | `/api/students/:id` | Delete student |
| GET | `/api/departments` | List departments/courses |
| POST | `/api/departments` | Add a department |

List responses contain `{ success, data, pagination }`. Student create/update accepts JSON matching the fields in the registration form. `department` must be a Department UUID and `course` must be offered by that department. Responses use 201 for creates, 400 for malformed/invalid input, 404 for missing records/routes, 409 for duplicate unique fields, and 500 for unexpected errors.

## Postman

Import `postman/Student-Management.postman_collection.json` and `postman/Student-Management.postman_environment.json`, then select **Smart Student Management - Local**. The environment sets `baseUrl` to `http://localhost:5000`. Run Health, then Get Departments to set `departmentId`, then Create Student. The collection covers list/detail/update/delete, search, stats, department listing/creation, invalid UUIDs, missing fields, invalid email, duplicate email, and health.

## Deployment

### Vercel (full-stack deployment)

This repository includes `vercel.json` and `api/index.js`; Vercel deploys the Express API as a Node serverless function and serves the frontend from the same origin.

1. The Vercel project is named `student-management-bhushan`; its production domain is `https://student-management-bhushan.vercel.app`.
2. A Neon free-tier Postgres database is connected to Production, Preview and Development as `DATABASE_URL`. The API creates its tables and indexes on first use.
3. A private Vercel Blob store is connected to the same environments using Vercel OIDC. Profile images never receive public Blob URLs.
4. Run `vercel --prod` from this repository to publish changes. Confirm `/api/health` returns `success: true` and then use the dashboard.

The frontend and API share an origin on Vercel, so no separate frontend API URL or CORS origin is required. Vercel deployments do not receive the local `.env` file.

### Troubleshooting

- `DATABASE_URL is not configured`: pull the Vercel Development environment for local work, or check the Vercel project has the Neon integration connected.
- Neon connection error: check the Neon resource status and ensure `DATABASE_URL` is assigned to the active Vercel environment.
- CORS error on a separately hosted frontend: ensure `CLIENT_ORIGIN` exactly matches that deployed site origin, including `https://` and any `www` host.
- Dashboard is empty: the database may be empty; run `npm run seed` locally with the deployment URI configured, or add records through the app.
- Profile image too large: use an image no larger than 600 KB. Images are stored separately in private Blob and referenced by pathname in Postgres.

## Scope notes

This assignment build has no authentication provider or role system; the administrator label is interface-only, and sign-out reports that no session is active. Attendance is a per-student summary percentage, not a daily roll-call ledger. The API intentionally exposes no delete/edit-department or course CRUD endpoints beyond the requested department list/create contract.