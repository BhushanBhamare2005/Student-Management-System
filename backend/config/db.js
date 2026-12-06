const { neon } = require('@neondatabase/serverless');

let client;
let schemaPromise;

const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(80) NOT NULL UNIQUE,
    code VARCHAR(12) NOT NULL UNIQUE,
    description VARCHAR(500) NOT NULL DEFAULT '',
    courses TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id VARCHAR(30) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    profile_photo TEXT,
    email VARCHAR(254) NOT NULL UNIQUE,
    mobile VARCHAR(24) NOT NULL,
    gender VARCHAR(30) NOT NULL CHECK (gender IN ('Female', 'Male', 'Non-binary', 'Prefer not to say')),
    date_of_birth DATE NOT NULL,
    address VARCHAR(250) NOT NULL,
    city VARCHAR(80) NOT NULL,
    state VARCHAR(80) NOT NULL,
    pin_code VARCHAR(10) NOT NULL,
    department_id UUID NOT NULL REFERENCES departments(id),
    course VARCHAR(100) NOT NULL,
    academic_year VARCHAR(9) NOT NULL,
    semester SMALLINT NOT NULL CHECK (semester BETWEEN 1 AND 12),
    admission_date DATE NOT NULL,
    status VARCHAR(16) NOT NULL CHECK (status IN ('Active', 'Inactive', 'Graduated')),
    parent_name VARCHAR(120) NOT NULL,
    parent_contact VARCHAR(24) NOT NULL,
    emergency_contact VARCHAR(24) NOT NULL,
    attendance_rate NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (attendance_rate BETWEEN 0 AND 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  'CREATE INDEX IF NOT EXISTS students_department_idx ON students(department_id)',
  'CREATE INDEX IF NOT EXISTS students_academic_status_idx ON students(academic_year, semester, status)',
  'CREATE INDEX IF NOT EXISTS students_admission_date_idx ON students(admission_date DESC)'
];

function getClient() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured. Connect a Postgres database and set DATABASE_URL.');
  if (!client) client = neon(process.env.DATABASE_URL);
  return client;
}

function query(statement, values = []) {
  return getClient().query(statement, values);
}

async function connectDatabase() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await query('SELECT 1');
      for (const statement of schemaStatements) await query(statement);
    })().catch((error) => {
      schemaPromise = undefined;
      throw error;
    });
  }
  await schemaPromise;
}

module.exports = { connectDatabase, query };