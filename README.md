# MITAOE Student Management

A responsive college administration dashboard backed by an Express REST API and MongoDB/Mongoose. Student records and dashboard aggregates come from the configured database; there is no local-storage or hardcoded-record fallback.

## Requirements

- Node.js 18.11 or newer and npm
- MongoDB locally, or a MongoDB Atlas cluster

## Run locally

1. Install packages: `npm install`
2. Copy `.env.example` to `.env` and set `MONGODB_URI` to your local MongoDB URI or Atlas connection string. Keep the URI out of source control.
3. Optional demo records: `npm run seed`. The seed script creates/updates four departments and 12 example student records; it does not delete existing records.
4. Start the server: `npm run dev` (auto-reload) or `npm start`.
5. Open `http://localhost:5000`. The health endpoint is `http://localhost:5000/api/health`.

If the database cannot be reached, the web interface still starts, logs the connection error, and `/api/health` reports HTTP 503. Data requests return an error response; records are never mocked or stored only in the browser. If the connection drops later, health also reports HTTP 503.

## Features

- Dashboard totals and department, year, gender and monthly-admission charts aggregated from MongoDB.
- Student create, profile, edit and confirmed delete flows; MongoDB-generated unique student IDs; optional profile images stored as capped data URLs.
- Live debounced name/email/ID search, department/semester/year/status filters, sorting, pagination and CSV export.
- Department and course management, attendance summaries and reports.
- Server-side field validation, duplicate handling, ObjectId validation, rate limiting, Helmet, CORS allow-listing and Mongo operator sanitization.
- Responsive layouts, loading/empty/error states, and operation toasts.

## REST API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | API and MongoDB readiness |
| GET | `/api/students` | List, search and filter; `q`, `department`, `semester`, `academicYear`, `status`, `sort`, `order`, `page`, `limit` |
| GET | `/api/students/search?q=...` | Search name, email or generated student ID |
| GET | `/api/students/stats` | Live dashboard totals and chart aggregates |
| POST | `/api/students` | Create student |
| GET | `/api/students/:id` | Read student profile |
| PUT | `/api/students/:id` | Update student |
| DELETE | `/api/students/:id` | Delete student |
| GET | `/api/departments` | List departments/courses |
| POST | `/api/departments` | Add a department |

List responses contain `{ success, data, pagination }`. Student create/update accepts JSON matching the fields in the registration form. `department` must be a Department MongoDB ObjectId and `course` must be offered by that department. Responses use 201 for creates, 400 for malformed/invalid input, 404 for missing records/routes, 409 for duplicate unique fields, and 500 for unexpected errors.

## Postman

Import `postman/Student-Management.postman_collection.json` and `postman/Student-Management.postman_environment.json`, then select **Smart Student Management - Local**. The environment sets `baseUrl` to `http://localhost:5000`. Run Health, then Get Departments to set `departmentId`, then Create Student. The collection covers list/detail/update/delete, search, stats, department listing/creation, invalid IDs, missing fields, invalid email, duplicate email, and health. Database outage behavior is tested by stopping MongoDB and observing startup failure or a 503 health response after a runtime disconnect.

## Deployment

### MongoDB Atlas

1. Create a cluster and database user with a strong password; grant access only to the project database.
2. Configure Atlas Network Access for the Render service. Avoid `0.0.0.0/0` for production unless necessary; use a fixed outbound IP arrangement where available.
3. Copy the Atlas connection string and replace the password/database name. Store it only as the backend `MONGODB_URI` environment variable.

### Render (full-stack deployment)

1. Push this repository to a Git provider and create a Render **Web Service** for the repository.
2. Use build command `npm install` and start command `npm start`; Node 18+ is required.
3. Add `MONGODB_URI`, `NODE_ENV=production`, and `CLIENT_ORIGIN=https://your-render-service.onrender.com` to the service environment. The service listens on Render's `PORT`.
4. Render serves the frontend and API from the same origin. Confirm `/api/health` returns `success: true` before using the dashboard.

### Optional Vercel frontend

The recommended simple deployment is the Render full-stack service above. To host only the static frontend on Vercel, deploy the `frontend` directory and set `window.STUDENT_API_URL` in `frontend/js/config.js` to the HTTPS Render API origin (for example `https://your-service.onrender.com`, with no trailing slash). Set the Render service's `CLIENT_ORIGIN` to the exact Vercel origin. Redeploy both sides after changing these values. The browser never receives the MongoDB URI.

### Troubleshooting

- `MONGODB_URI is not configured`: add the variable to the backend environment and restart.
- Atlas connection timeout: verify database user credentials, IP access list and URI-escaped special characters in passwords.
- CORS error on Vercel: ensure `CLIENT_ORIGIN` exactly matches the deployed site origin, including `https://` and any `www` host.
- Dashboard is empty: the database may be empty; run `npm run seed` locally with the deployment URI configured, or add records through the app.
- Profile image too large: use an image no larger than 600 KB. Image bytes are stored in the student document, so use an object-storage service instead for larger production media.

## Scope notes

This assignment build has no authentication provider or role system; the administrator label is interface-only, and sign-out reports that no session is active. Attendance is a per-student summary percentage, not a daily roll-call ledger. The API intentionally exposes no delete/edit-department or course CRUD endpoints beyond the requested department list/create contract.