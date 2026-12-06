# MITAOE Student Management

A responsive college administration dashboard backed by an Express REST API, MongoDB Atlas, Mongoose, and private Vercel Blob storage. Student records and dashboard aggregates come from MongoDB; profile images are stored privately in Blob. There is no local-storage or hardcoded-record fallback.

## Requirements

- Node.js 20 or newer and npm
- A MongoDB Atlas database (or a local MongoDB instance)
- Vercel Blob for private profile-image storage (the Vercel project is already connected to one)

## Run locally

1. Install packages: `npm install`
2. Link this checkout to the Vercel project: `vercel link --yes --team bhushan-5f6d --project student-management-bhushan`.
3. Configure the MongoDB connection string in your ignored `.env.local` file:

   `MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/student_management`

4. Pull Development environment variables for Blob storage if required: `vercel env pull .env.local --environment development`.
5. Optional demo records: `npm run seed`. The seed script creates/updates four departments and 12 example student records; it does not delete existing records.
6. Start the server: `npm run dev` (auto-reload) or `npm start`.
7. Open `http://localhost:5000`. The health endpoint is `http://localhost:5000/api/health`.

If `MONGODB_URI` cannot be reached, the web interface still starts and `/api/health` reports HTTP 503. Data requests return an error response; records are never mocked or stored only in the browser. MongoDB collections and indexes are initialized automatically on the first API request.

## Features

- Dashboard totals and department, year, gender and monthly-admission charts aggregated from MongoDB.
- Student create, profile, edit and confirmed delete flows; unique generated student IDs; optional profile images stored in private Blob.
- Live debounced name/email/ID search, department/semester/year/status filters, sorting, pagination and CSV export.
- Department and course management, attendance summaries and reports.
- Server-side field validation, duplicate handling, ObjectId validation, rate limiting, Helmet and CORS allow-listing.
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

List responses contain `{ success, data, pagination }`. Student create/update accepts JSON matching the fields in the registration form. `department` must be a valid Department MongoDB ObjectId and `course` must be offered by that department. Responses use 201 for creates, 400 for malformed/invalid input, 404 for missing records/routes, 409 for duplicate unique fields, and 500 for unexpected errors.

## MongoDB Database Structure

The application uses Mongoose schemas and MongoDB collections.

- `students` – student personal, academic and contact information.
- `departments` – department details and associated courses.

Relationships are maintained using MongoDB ObjectId references. Student IDs and unique email fields have appropriate unique indexes. Dashboard statistics use MongoDB aggregation pipelines.

## Postman

Import `postman/Student-Management.postman_collection.json` and `postman/Student-Management.postman_environment.json`, then select **Smart Student Management - Local**. The environment sets `baseUrl` to `http://localhost:5000`.

Run Health, then Get Departments to set `departmentId`, then Create Student.

The collection covers list/detail/update/delete, search, stats, department listing/creation, invalid ObjectIds, missing fields, invalid email, duplicate email, and health.

## Deployment

### Vercel (Full-stack deployment)

This repository includes `vercel.json` and `api/index.js`; Vercel deploys the Express API as a Node serverless function and serves the frontend from the same origin.

1. The Vercel project is named `student-management-bhushan`; its production domain is `https://student-management-bhushan.vercel.app`.
2. A MongoDB Atlas database is connected through the `MONGODB_URI` environment variable in Production, Preview and Development.
3. A private Vercel Blob store is connected to the same environments using Vercel OIDC. Profile images never receive public Blob URLs.
4. Run `vercel --prod` from this repository to publish changes.
5. Confirm `/api/health` returns `success: true` and then use the dashboard.

The frontend and API share an origin on Vercel, so no separate frontend API URL or CORS origin is required. Vercel deployments do not receive the local `.env` file.

## Troubleshooting

- `MONGODB_URI is not configured`: configure the MongoDB connection string in your local `.env.local` file or Vercel environment variables.
- MongoDB connection error: check the Atlas cluster status, database username/password, network access IP allow-list and connection string.
- MongoDB authentication failed: verify the database user credentials and URL-encode special characters in the password.
- CORS error on a separately hosted frontend: ensure `CLIENT_ORIGIN` exactly matches that deployed site origin, including `https://` and any `www` host.
- Dashboard is empty: the database may be empty; run `npm run seed` with the MongoDB connection URI configured, or add records through the app.
- Profile image too large: use an image no larger than 600 KB. Images are stored separately in private Blob and referenced by pathname in MongoDB.

## Scope Notes

This assignment build has no authentication provider or role system; the administrator label is interface-only, and sign-out reports that no session is active.

Attendance is a per-student summary percentage, not a daily roll-call ledger.

The API intentionally exposes no delete/edit-department or course CRUD endpoints beyond the requested department list/create contract.
