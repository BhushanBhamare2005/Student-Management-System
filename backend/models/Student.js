const crypto = require('node:crypto');
const mongoose = require('mongoose');

const phonePattern = /^\+?[0-9][0-9\s()-]{7,19}$/;

const studentSchema = new mongoose.Schema({
  studentId: { type: String, unique: true, index: true, trim: true },
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  profilePhoto: { type: String, trim: true, default: '' },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address']
  },
  mobile: { type: String, required: true, trim: true, match: [phonePattern, 'Enter a valid phone number'] },
  gender: { type: String, required: true, enum: ['Female', 'Male', 'Non-binary', 'Prefer not to say'] },
  dateOfBirth: { type: Date, required: true },
  address: { type: String, required: true, trim: true, maxlength: 250 },
  city: { type: String, required: true, trim: true, maxlength: 80 },
  state: { type: String, required: true, trim: true, maxlength: 80 },
  pinCode: { type: String, required: true, trim: true, match: [/^[A-Za-z0-9 -]{4,10}$/, 'Enter a valid postal code'] },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
  course: { type: String, required: true, trim: true, maxlength: 100 },
  academicYear: { type: String, required: true, trim: true, match: [/^\d{4}-\d{2,4}$/, 'Use a year such as 2025-26'] },
  semester: { type: Number, required: true, min: 1, max: 12 },
  admissionDate: { type: Date, required: true, default: Date.now, index: true },
  status: { type: String, required: true, enum: ['Active', 'Inactive', 'Graduated'], default: 'Active', index: true },
  parentName: { type: String, required: true, trim: true, maxlength: 120 },
  parentContact: { type: String, required: true, trim: true, match: [phonePattern, 'Enter a valid guardian phone number'] },
  emergencyContact: { type: String, required: true, trim: true, match: [phonePattern, 'Enter a valid emergency phone number'] },
  attendanceRate: { type: Number, min: 0, max: 100, default: 0 }
}, { timestamps: true });

studentSchema.pre('validate', function generateStudentId() {
  if (!this.studentId) {
    const year = new Date().getFullYear();
    this.studentId = `SSM-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }
});

studentSchema.index({ fullName: 'text', email: 'text', studentId: 'text' });
studentSchema.index({ academicYear: 1, semester: 1, status: 1 });

module.exports = mongoose.model('Student', studentSchema);