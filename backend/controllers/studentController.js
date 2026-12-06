const crypto = require('node:crypto');
const { Readable } = require('node:stream');
const { put, get, del } = require('@vercel/blob');
const { query } = require('../config/db');
const { parseStudent } = require('../validation/schemas');

const studentSelect = `SELECT
  s.id AS "_id", s.student_id AS "studentId", s.full_name AS "fullName",
  CASE WHEN s.profile_photo IS NULL THEN '' ELSE '/api/students/' || s.id::text || '/photo' END AS "profilePhoto",
  s.email, s.mobile, s.gender, s.date_of_birth AS "dateOfBirth", s.address, s.city, s.state,
  s.pin_code AS "pinCode", s.department_id AS "departmentId", s.course,
  s.academic_year AS "academicYear", s.semester, s.admission_date AS "admissionDate",
  s.status, s.parent_name AS "parentName", s.parent_contact AS "parentContact",
  s.emergency_contact AS "emergencyContact", s.attendance_rate AS "attendanceRate",
  s.created_at AS "createdAt", s.updated_at AS "updatedAt",
  jsonb_build_object('_id', d.id, 'name', d.name, 'code', d.code, 'courses', d.courses) AS department
  FROM students s JOIN departments d ON d.id = s.department_id`;

function dateValue(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

function buildFilters(params) {
  const clauses = [];
  const values = [];
  const add = (clause, value) => {
    values.push(value);
    clauses.push(clause.replace('?', `$${values.length}`));
  };
  const term = String(params.q || params.search || '').trim();
  if (term) add('(POSITION(LOWER(?) IN LOWER(s.full_name)) > 0 OR POSITION(LOWER(?) IN LOWER(s.email)) > 0 OR POSITION(LOWER(?) IN LOWER(s.student_id)) > 0)', term);
  if (term) {
    const position = values.length;
    clauses[clauses.length - 1] = `(POSITION(LOWER($${position}) IN LOWER(s.full_name)) > 0 OR POSITION(LOWER($${position}) IN LOWER(s.email)) > 0 OR POSITION(LOWER($${position}) IN LOWER(s.student_id)) > 0)`;
  }
  if (params.department) add('s.department_id = ?::uuid', params.department);
  if (params.semester) add('s.semester = ?::smallint', Number(params.semester));
  if (params.academicYear) add('s.academic_year = ?', String(params.academicYear));
  if (['Active', 'Inactive', 'Graduated'].includes(params.status)) add('s.status = ?', params.status);
  return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', values };
}

async function loadStudent(id) {
  const rows = await query(`${studentSelect} WHERE s.id = $1::uuid`, [id]);
  return rows[0];
}

function studentValues(student) {
  return [
    student.studentId,
    student.fullName,
    student.profilePhoto || null,
    student.email,
    student.mobile,
    student.gender,
    dateValue(student.dateOfBirth),
    student.address,
    student.city,
    student.state,
    student.pinCode,
    student.department,
    student.course,
    student.academicYear,
    student.semester,
    dateValue(student.admissionDate),
    student.status,
    student.parentName,
    student.parentContact,
    student.emergencyContact,
    student.attendanceRate
  ];
}

async function savePhoto(dataUrl, studentId) {
  if (!dataUrl) return null;
  const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw new Error('Profile photo must be a JPEG, PNG, WebP or GIF image.');
  const image = Buffer.from(match[2], 'base64');
  if (!image.length || image.length > 600 * 1024) throw new Error('Profile photo must be 600 KB or smaller.');
  const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[match[1]];
  const blob = await put(`students/${studentId}/${crypto.randomUUID()}.${extension}`, image, {
    access: 'private',
    contentType: match[1],
    addRandomSuffix: true
  });
  return blob.pathname;
}

async function removePhoto(pathname) {
  if (pathname) await del(pathname, { access: 'private' });
}

async function validateDepartment(departmentId, course) {
  const rows = await query('SELECT courses FROM departments WHERE id = $1::uuid', [departmentId]);
  if (!rows.length) return 'Choose a department that exists.';
  if (!rows[0].courses.includes(course)) return 'Choose a course offered by the selected department.';
  return null;
}

async function listStudents(req, res, next) {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const filters = buildFilters(req.query);
    const sortField = req.query.sort === 'name' ? 's.full_name' : 's.admission_date';
    const sortOrder = req.query.order === 'asc' ? 'ASC' : 'DESC';
    const [students, totals] = await Promise.all([
      query(`${studentSelect} ${filters.where} ORDER BY ${sortField} ${sortOrder}, s.student_id ASC LIMIT $${filters.values.length + 1} OFFSET $${filters.values.length + 2}`, [...filters.values, limit, (page - 1) * limit]),
      query(`SELECT COUNT(*)::int AS total FROM students s ${filters.where}`, filters.values)
    ]);
    const total = totals[0].total;
    res.json({ success: true, data: students, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
}

async function getStudent(req, res, next) {
  try {
    const student = await loadStudent(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student record was not found.' });
    return res.json({ success: true, data: student });
  } catch (error) { return next(error); }
}

async function getStudentPhoto(req, res, next) {
  try {
    const rows = await query('SELECT profile_photo FROM students WHERE id = $1::uuid', [req.params.id]);
    if (!rows.length || !rows[0].profile_photo) return res.status(404).json({ success: false, message: 'Student photo was not found.' });
    const blob = await get(rows[0].profile_photo, { access: 'private' });
    if (!blob?.stream) return res.status(404).json({ success: false, message: 'Student photo was not found.' });
    res.set({ 'Content-Type': blob.blob.contentType || 'application/octet-stream', 'Cache-Control': 'private, no-store' });
    return Readable.fromWeb(blob.stream).pipe(res);
  } catch (error) { return next(error); }
}

async function createStudent(req, res, next) {
  let photoPath;
  try {
    const student = parseStudent(req.body);
    const departmentError = await validateDepartment(student.department, student.course);
    if (departmentError) return res.status(400).json({ success: false, message: departmentError });
    const id = crypto.randomUUID();
    student.studentId = `SSM-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    photoPath = await savePhoto(student.profilePhoto, id);
    student.profilePhoto = photoPath;
    const columns = 'id, student_id, full_name, profile_photo, email, mobile, gender, date_of_birth, address, city, state, pin_code, department_id, course, academic_year, semester, admission_date, status, parent_name, parent_contact, emergency_contact, attendance_rate';
    const placeholders = Array.from({ length: 22 }, (_, index) => `$${index + 1}`).join(', ');
    await query(`INSERT INTO students (${columns}) VALUES (${placeholders})`, [id, ...studentValues(student)]);
    const saved = await loadStudent(id);
    return res.status(201).json({ success: true, message: 'Student created successfully.', data: saved });
  } catch (error) {
    if (photoPath) await removePhoto(photoPath).catch(() => {});
    return next(error);
  }
}

async function updateStudent(req, res, next) {
  let replacementPhoto;
  try {
    const rows = await query('SELECT * FROM students WHERE id = $1::uuid', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Student record was not found.' });
    const previous = rows[0];
    const incoming = parseStudent(req.body, true);
    const existing = {
      fullName: previous.full_name,
      email: previous.email,
      mobile: previous.mobile,
      gender: previous.gender,
      dateOfBirth: previous.date_of_birth,
      address: previous.address,
      city: previous.city,
      state: previous.state,
      pinCode: previous.pin_code,
      department: previous.department_id,
      course: previous.course,
      academicYear: previous.academic_year,
      semester: previous.semester,
      admissionDate: previous.admission_date,
      status: previous.status,
      parentName: previous.parent_name,
      parentContact: previous.parent_contact,
      emergencyContact: previous.emergency_contact,
      attendanceRate: previous.attendance_rate
    };
    const student = parseStudent({ ...existing, ...incoming });
    const departmentError = await validateDepartment(student.department, student.course);
    if (departmentError) return res.status(400).json({ success: false, message: departmentError });
    let photoPath = previous.profile_photo;
    if (incoming.profilePhoto?.startsWith('data:')) {
      replacementPhoto = await savePhoto(incoming.profilePhoto, req.params.id);
      photoPath = replacementPhoto;
    }
    student.profilePhoto = photoPath;
    const values = studentValues(student);
    await query(`UPDATE students SET
      full_name=$1, profile_photo=$2, email=$3, mobile=$4, gender=$5, date_of_birth=$6,
      address=$7, city=$8, state=$9, pin_code=$10, department_id=$11, course=$12,
      academic_year=$13, semester=$14, admission_date=$15, status=$16, parent_name=$17,
      parent_contact=$18, emergency_contact=$19, attendance_rate=$20, updated_at=NOW()
      WHERE id=$21::uuid`, [...values.slice(1), req.params.id]);
    if (replacementPhoto && previous.profile_photo) await removePhoto(previous.profile_photo).catch(() => {});
    const saved = await loadStudent(req.params.id);
    return res.json({ success: true, message: 'Student updated successfully.', data: saved });
  } catch (error) {
    if (replacementPhoto) await removePhoto(replacementPhoto).catch(() => {});
    return next(error);
  }
}

async function deleteStudent(req, res, next) {
  try {
    const rows = await query('DELETE FROM students WHERE id = $1::uuid RETURNING id, student_id, profile_photo', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Student record was not found.' });
    await removePhoto(rows[0].profile_photo).catch(() => {});
    return res.json({ success: true, message: 'Student deleted successfully.', data: { id: rows[0].id, studentId: rows[0].student_id } });
  } catch (error) { return next(error); }
}

async function getStats(req, res, next) {
  try {
    const [totals, byDepartment, byYear, byGender, monthly] = await Promise.all([
      query(`SELECT
        (SELECT COUNT(*)::int FROM students) AS students,
        (SELECT COUNT(*)::int FROM students WHERE status='Active') AS active,
        (SELECT COUNT(*)::int FROM students WHERE status='Inactive') AS inactive,
        (SELECT COUNT(*)::int FROM departments) AS departments,
        COALESCE((SELECT ROUND(AVG(attendance_rate))::int FROM students), 0) AS "averageAttendance",
        (SELECT COUNT(*)::int FROM students WHERE admission_date >= date_trunc('month', CURRENT_DATE)) AS "newAdmissions"`),
      query(`SELECT d.name AS label, COUNT(s.id)::int AS count FROM departments d LEFT JOIN students s ON s.department_id=d.id GROUP BY d.id, d.name ORDER BY count DESC, d.name`),
      query('SELECT academic_year AS label, COUNT(*)::int AS count FROM students GROUP BY academic_year ORDER BY academic_year'),
      query('SELECT gender AS label, COUNT(*)::int AS count FROM students GROUP BY gender ORDER BY gender'),
      query(`SELECT EXTRACT(YEAR FROM admission_date)::int AS year, EXTRACT(MONTH FROM admission_date)::int AS month, COUNT(*)::int AS count
        FROM students WHERE admission_date >= date_trunc('month', CURRENT_DATE) - INTERVAL '11 months'
        GROUP BY year, month ORDER BY year, month`)
    ]);
    res.json({ success: true, data: { totals: totals[0], charts: { byDepartment, byAcademicYear: byYear, byGender, monthlyAdmissions: monthly } } });
  } catch (error) { next(error); }
}

module.exports = { listStudents, getStudent, getStudentPhoto, createStudent, updateStudent, deleteStudent, getStats };