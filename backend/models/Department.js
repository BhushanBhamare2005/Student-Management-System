const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true, maxlength: 80 },
  code: { type: String, required: true, trim: true, uppercase: true, unique: true, maxlength: 12 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  courses: [{ type: String, trim: true, maxlength: 100 }]
}, { timestamps: true });

module.exports = mongoose.model('Department', departmentSchema);