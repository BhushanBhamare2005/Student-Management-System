const { z } = require('zod');

const phone = /^\+?[0-9][0-9\s()-]{7,19}$/;
const studentFields = {
  fullName: z.string().trim().min(1).max(120),
  profilePhoto: z.string().max(850000).optional(),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  mobile: z.string().trim().regex(phone, 'Enter a valid phone number'),
  gender: z.enum(['Female', 'Male', 'Non-binary', 'Prefer not to say']),
  dateOfBirth: z.coerce.date(),
  address: z.string().trim().min(1).max(250),
  city: z.string().trim().min(1).max(80),
  state: z.string().trim().min(1).max(80),
  pinCode: z.string().trim().regex(/^[A-Za-z0-9 -]{4,10}$/, 'Enter a valid postal code'),
  department: z.string().uuid(),
  course: z.string().trim().min(1).max(100),
  academicYear: z.string().regex(/^\d{4}-\d{2,4}$/, 'Use a year such as 2025-26'),
  semester: z.coerce.number().int().min(1).max(12),
  admissionDate: z.coerce.date(),
  status: z.enum(['Active', 'Inactive', 'Graduated']),
  parentName: z.string().trim().min(1).max(120),
  parentContact: z.string().trim().regex(phone, 'Enter a valid guardian phone number'),
  emergencyContact: z.string().trim().regex(phone, 'Enter a valid emergency phone number'),
  attendanceRate: z.coerce.number().min(0).max(100).default(0)
};

const departmentSchema = z.object({
  name: z.string().trim().min(1).max(80),
  code: z.string().trim().min(2).max(12).regex(/^[A-Za-z0-9-]+$/).transform((value) => value.toUpperCase()),
  description: z.string().trim().max(500).optional().default(''),
  courses: z.array(z.string().trim().min(1).max(100)).min(1)
});

function parseStudent(input, partial = false) {
  const schema = z.object(partial
    ? Object.fromEntries(Object.entries(studentFields).map(([key, value]) => [key, value.optional()]))
    : studentFields);
  return schema.parse(input);
}

module.exports = { parseStudent, departmentSchema };