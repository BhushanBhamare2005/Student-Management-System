require('dotenv').config();
require('dotenv').config({ path: '.env.local' });

const { connectDatabase, query } = require('../config/db');

const departmentData = [
  { name: 'School of Computing', code: 'COMP', description: 'Computing, software and information systems.', courses: ['Computer Science', 'Information Systems', 'Data Science'] },
  { name: 'School of Business', code: 'BUS', description: 'Business leadership, finance and enterprise.', courses: ['Business Administration', 'Accounting', 'Marketing'] },
  { name: 'School of Design', code: 'DES', description: 'Visual communication and human-centered design.', courses: ['Graphic Design', 'Interaction Design', 'Architecture'] },
  { name: 'School of Health Sciences', code: 'HEALTH', description: 'Health practice, research and public wellbeing.', courses: ['Nursing', 'Public Health', 'Health Administration'] }
];

const people = [
  ['Amara Okafor', 'amara.okafor@example.edu', 'Female', 'Computer Science', 'COMP', '2025-26', 3, 'Active', 94],
  ['Ethan Williams', 'ethan.williams@example.edu', 'Male', 'Business Administration', 'BUS', '2024-25', 5, 'Active', 88],
  ['Sofia Chen', 'sofia.chen@example.edu', 'Female', 'Interaction Design', 'DES', '2025-26', 2, 'Active', 97],
  ['Noah Patel', 'noah.patel@example.edu', 'Male', 'Data Science', 'COMP', '2023-24', 7, 'Active', 82],
  ['Zara Mensah', 'zara.mensah@example.edu', 'Female', 'Nursing', 'HEALTH', '2024-25', 4, 'Active', 91],
  ['Lucas Rivera', 'lucas.rivera@example.edu', 'Male', 'Accounting', 'BUS', '2025-26', 1, 'Active', 78],
  ['Mina Park', 'mina.park@example.edu', 'Non-binary', 'Graphic Design', 'DES', '2023-24', 8, 'Graduated', 89],
  ['Aarav Singh', 'aarav.singh@example.edu', 'Male', 'Information Systems', 'COMP', '2024-25', 6, 'Active', 86],
  ['Isabella Brown', 'isabella.brown@example.edu', 'Female', 'Public Health', 'HEALTH', '2025-26', 2, 'Active', 93],
  ['Theo Martin', 'theo.martin@example.edu', 'Prefer not to say', 'Marketing', 'BUS', '2023-24', 8, 'Inactive', 61],
  ['Leila Haddad', 'leila.haddad@example.edu', 'Female', 'Architecture', 'DES', '2024-25', 5, 'Active', 95],
  ['Daniel Kim', 'daniel.kim@example.edu', 'Male', 'Health Administration', 'HEALTH', '2025-26', 1, 'Active', 84]
];

async function seed() {
  await connectDatabase();
  const departmentMap = new Map();
  for (const data of departmentData) {
    const rows = await query(`INSERT INTO departments (name, code, description, courses)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (code) DO UPDATE SET name=$1, description=$3, courses=$4, updated_at=NOW()
      RETURNING id, code`, [data.name, data.code, data.description, data.courses]);
    departmentMap.set(rows[0].code, rows[0].id);
  }

  const now = new Date();
  for (let index = 0; index < people.length; index += 1) {
    const [fullName, email, gender, course, code, academicYear, semester, status, attendanceRate] = people[index];
    const dateOfBirth = new Date(Date.UTC(2002 + (index % 5), index % 12, 4 + index)).toISOString().slice(0, 10);
    const admissionDate = new Date(now.getFullYear(), now.getMonth() - ((index * 2) % 12), 3 + index).toISOString().slice(0, 10);
    await query(`INSERT INTO students (
      student_id, full_name, email, mobile, gender, date_of_birth, address, city, state, pin_code,
      department_id, course, academic_year, semester, admission_date, status, parent_name,
      parent_contact, emergency_contact, attendance_rate
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
    ON CONFLICT (email) DO UPDATE SET
      full_name=EXCLUDED.full_name, mobile=EXCLUDED.mobile, gender=EXCLUDED.gender,
      date_of_birth=EXCLUDED.date_of_birth, address=EXCLUDED.address, city=EXCLUDED.city,
      state=EXCLUDED.state, pin_code=EXCLUDED.pin_code, department_id=EXCLUDED.department_id,
      course=EXCLUDED.course, academic_year=EXCLUDED.academic_year, semester=EXCLUDED.semester,
      admission_date=EXCLUDED.admission_date, status=EXCLUDED.status, parent_name=EXCLUDED.parent_name,
      parent_contact=EXCLUDED.parent_contact, emergency_contact=EXCLUDED.emergency_contact,
      attendance_rate=EXCLUDED.attendance_rate, updated_at=NOW()`, [
      `SSM-DEMO-${String(index + 1).padStart(4, '0')}`,
      fullName,
      email,
      `+1 555 014 ${String(2200 + index).slice(-4)}`,
      gender,
      dateOfBirth,
      `${100 + index} Cedar Avenue`,
      ['Portland', 'Madison', 'Austin', 'Halifax'][index % 4],
      ['Oregon', 'Wisconsin', 'Texas', 'Nova Scotia'][index % 4],
      `${97000 + index}`,
      departmentMap.get(code),
      course,
      academicYear,
      semester,
      admissionDate,
      status,
      `${['Amina', 'James', 'Priya', 'Maria'][index % 4]} ${fullName.split(' ').at(-1)}`,
      `+1 555 018 ${String(3300 + index).slice(-4)}`,
      `+1 555 019 ${String(4400 + index).slice(-4)}`,
      attendanceRate
    ]);
  }

  console.log(`Seed complete: ${departmentData.length} departments and ${people.length} student records are available (existing demo emails updated).`);
}

seed()
  .catch((error) => {
    console.error(`Seed failed: ${error.message}`);
    process.exitCode = 1;
  });