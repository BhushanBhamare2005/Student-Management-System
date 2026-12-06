const Department = require('../models/Department');

async function listDepartments(req, res, next) {
  try {
    const departments = await Department.find().sort({ name: 1 }).lean();
    res.json({ success: true, data: departments });
  } catch (error) { next(error); }
}

async function createDepartment(req, res, next) {
  try {
    const department = await Department.create({
      name: req.body.name,
      code: req.body.code,
      description: req.body.description || '',
      courses: Array.isArray(req.body.courses) ? req.body.courses : []
    });
    res.status(201).json({ success: true, message: 'Department created successfully.', data: department });
  } catch (error) { next(error); }
}

module.exports = { listDepartments, createDepartment };