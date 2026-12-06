const mongoose = require('mongoose');
const Student = require('../models/Student');
const Department = require('../models/Department');

const populateDepartment = { path: 'department', select: 'name code courses' };

async function listStudents(req, res, next) {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const filter = {};
    const searchTerm = String(req.query.q || req.query.search || '').trim();

    if (searchTerm) {
      const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matcher = new RegExp(escaped, 'i');
      filter.$or = [{ fullName: matcher }, { email: matcher }, { studentId: matcher }];
    }
    if (req.query.department && mongoose.isValidObjectId(req.query.department)) filter.department = req.query.department;
    if (req.query.semester) filter.semester = Number(req.query.semester);
    if (req.query.academicYear) filter.academicYear = String(req.query.academicYear);
    if (req.query.status && ['Active', 'Inactive', 'Graduated'].includes(req.query.status)) filter.status = req.query.status;

    const sortField = ['name', 'admissionDate'].includes(req.query.sort) ? req.query.sort : 'admissionDate';
    const sort = { [sortField === 'name' ? 'fullName' : 'admissionDate']: req.query.order === 'asc' ? 1 : -1 };
    const [students, total] = await Promise.all([
      Student.find(filter).populate(populateDepartment).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      Student.countDocuments(filter)
    ]);

    res.json({ success: true, data: students, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
}

async function getStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id).populate(populateDepartment).lean();
    if (!student) return res.status(404).json({ success: false, message: 'Student record was not found.' });
    return res.json({ success: true, data: student });
  } catch (error) { return next(error); }
}

async function createStudent(req, res, next) {
  try {
    const department = await Department.findById(req.body.department);
    if (!department) return res.status(400).json({ success: false, message: 'Choose a department that exists.' });
    if (department.courses.length && !department.courses.includes(req.body.course)) {
      return res.status(400).json({ success: false, message: 'Choose a course offered by the selected department.' });
    }
    const student = await Student.create(req.body);
    const saved = await student.populate(populateDepartment);
    return res.status(201).json({ success: true, message: 'Student created successfully.', data: saved });
  } catch (error) { return next(error); }
}

async function updateStudent(req, res, next) {
  try {
    if (req.body.department) {
      const department = await Department.findById(req.body.department);
      if (!department) return res.status(400).json({ success: false, message: 'Choose a department that exists.' });
      if (req.body.course && department.courses.length && !department.courses.includes(req.body.course)) {
        return res.status(400).json({ success: false, message: 'Choose a course offered by the selected department.' });
      }
    }
    const student = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).populate(populateDepartment);
    if (!student) return res.status(404).json({ success: false, message: 'Student record was not found.' });
    return res.json({ success: true, message: 'Student updated successfully.', data: student });
  } catch (error) { return next(error); }
}

async function deleteStudent(req, res, next) {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student record was not found.' });
    return res.json({ success: true, message: 'Student deleted successfully.', data: { id: student._id, studentId: student.studentId } });
  } catch (error) { return next(error); }
}

async function getStats(req, res, next) {
  try {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const yearStart = new Date();
    yearStart.setMonth(yearStart.getMonth() - 11, 1);
    yearStart.setHours(0, 0, 0, 0);

    const [total, active, inactive, departmentCount, attendance, newAdmissions, byDepartment, byYear, byGender, monthly] = await Promise.all([
      Student.countDocuments(),
      Student.countDocuments({ status: 'Active' }),
      Student.countDocuments({ status: 'Inactive' }),
      Department.countDocuments(),
      Student.aggregate([{ $group: { _id: null, average: { $avg: '$attendanceRate' } } }]),
      Student.countDocuments({ admissionDate: { $gte: monthStart } }),
      Student.aggregate([
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'department' } },
        { $unwind: { path: '$department', preserveNullAndEmptyArrays: true } },
        { $project: { _id: 0, label: { $ifNull: ['$department.name', 'Unassigned'] }, count: 1 } },
        { $sort: { count: -1 } }
      ]),
      Student.aggregate([{ $group: { _id: '$academicYear', count: { $sum: 1 } } }, { $project: { _id: 0, label: '$_id', count: 1 } }, { $sort: { label: 1 } }]),
      Student.aggregate([{ $group: { _id: '$gender', count: { $sum: 1 } } }, { $project: { _id: 0, label: '$_id', count: 1 } }, { $sort: { label: 1 } }]),
      Student.aggregate([
        { $match: { admissionDate: { $gte: yearStart } } },
        { $group: { _id: { year: { $year: '$admissionDate' }, month: { $month: '$admissionDate' } }, count: { $sum: 1 } } },
        { $project: { _id: 0, year: '$_id.year', month: '$_id.month', count: 1 } },
        { $sort: { year: 1, month: 1 } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        totals: { students: total, active, inactive, departments: departmentCount, averageAttendance: Math.round(attendance[0]?.average || 0), newAdmissions },
        charts: { byDepartment, byAcademicYear: byYear, byGender, monthlyAdmissions: monthly }
      }
    });
  } catch (error) { next(error); }
}

module.exports = { listStudents, getStudent, createStudent, updateStudent, deleteStudent, getStats };