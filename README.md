# MITAOE Student Management

A responsive college administration dashboard backed by an Express REST API and MongoDB/Mongoose. Student records and dashboard aggregates come from the configured database; there is no local-storage or hardcoded-record fallback.

## Requirements

- Node.js 18.11 or newer and npm
- MongoDB locally, or a MongoDB Atlas cluster

## Run locally

1. Install packages: `npm install`.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` to your local MongoDB URI or Atlas connection string. Keep the URI out of source control.
3. Optional demo records: `npm run seed`. The seed script creates or updates four departments and 12 example students without deleting existing records.
4. Start the server: `npm run dev` or `npm start`.
5. Open `http://localhost:5000`. Check database readiness at `http://localhost:5000/api/health`.

The web interface still starts if MongoDB is unavailable. Health and data endpoints report the connection failure instead of returning mock records.

## Features

- Live dashboard totals and MongoDB aggregation charts for department, academic year, gender, and admissions.
- Student create, profile, edit, and confirmed delete flows with generated unique student IDs.
- Optional profile photos stored as capped data URLs in MongoDB documents.
- Debounced search, department/semester/year/status filters, sorting, pagination, and CSV export.
- Department and course management, attendance summaries, and reports.
- Server-side field validation, duplicate handling, ObjectId validation, rate limiting, Helmet, and CORS allow-listing.
- Responsive layouts, loading/empty/error states, and operation toasts.

## REST API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | API and MongoDB readiness |
| GET | `/api/students` | List/search/filter using `q`, `department`, `semester`, `academicYear`, `status`, `sort`, `order`, `page`, and `limit` |
| GET | `/api/students/search?q=...` | Search name, email, or student ID |
| GET | `/api/students/stats` | Live dashboard totals and chart aggregates |
| POST | `/api/students` | Create student |
| GET | `/api/students/:id` | Read student profile |
| PUT | `/api/students/:id` | Update student |
| DELETE | `/api/students/:id` | Delete student |
| GET | `/api/departments` | List departments/courses |
| POST | `/api/departments` | Add a department |

Student `department` values are MongoDB ObjectIds and `course` must be offered by that department. Responses use 201 for creates, 400 for invalid input, 404 for missing records/routes, 409 for duplicate unique fields, and 500 for unexpected errors.

## Database Structure

Mongoose models map to MongoDB `students` and `departments` collections. Student records reference departments by ObjectId; unique indexes protect student IDs and email addresses. Dashboard analytics use MongoDB aggregation pipelines.

## Postman

Import `postman/Student-Management.postman_collection.json` and `postman/Student-Management.postman_environment.json`, then select **Smart Student Management - Local**. It uses `http://localhost:5000`. Run Health, then Get Departments to set `departmentId`, then Create Student. The collection covers CRUD, search, stats, department operations, invalid ObjectIds, missing fields, invalid email, duplicate email, and database health.

## MongoDB Atlas

1. Create a MongoDB Atlas cluster and database user.
2. Allow the backend host in Atlas Network Access.
3. Add the Atlas connection string as `MONGODB_URI` in the backend environment. Keep credentials out of GitHub.
4. Run `npm run seed` to load sample data, then verify `/api/health` returns `success: true`.

## GitHub and Vercel

GitHub `main` contains this MongoDB/Mongoose implementation. The existing Vercel production site remains on the separate Neon Postgres/Blob implementation and has not been changed. This MongoDB source branch does not include Vercel serverless configuration; do not run `vercel --prod` from this branch.

## Scope Notes

This assignment build has no authentication provider or role system; the administrator label is interface-only, and sign-out reports that no session is active. Attendance is a per-student summary percentage, not a daily roll-call ledger. Department listing/creation is included; department editing and deletion are not.