const { query } = require('../config/db');
const { departmentSchema } = require('../validation/schemas');

async function listDepartments(req, res, next) {
  try {
    const departments = await query('SELECT id AS "_id", name, code, description, courses, created_at AS "createdAt", updated_at AS "updatedAt" FROM departments ORDER BY name');
    res.json({ success: true, data: departments });
  } catch (error) { next(error); }
}

async function createDepartment(req, res, next) {
  try {
    const body = departmentSchema.parse(req.body);
    const rows = await query(`INSERT INTO departments (name, code, description, courses)
      VALUES ($1, $2, $3, $4) RETURNING id AS "_id", name, code, description, courses, created_at AS "createdAt", updated_at AS "updatedAt"`,
    [body.name, body.code, body.description, body.courses]);
    const department = rows[0];
    res.status(201).json({ success: true, message: 'Department created successfully.', data: department });
  } catch (error) { next(error); }
}

module.exports = { listDepartments, createDepartment };