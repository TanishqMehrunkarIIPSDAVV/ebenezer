import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { env } from '../config/env.js';
import { Designation } from '../models/Designation.js';
import { Department } from '../models/Department.js';
import { User } from '../models/User.js';
import { ReportCategory } from '../models/ReportCategory.js';

const initialDepartments = [
  ['Pre-Primary', 'PRE_PRIMARY'],
  ['Primary', 'PRIMARY'],
  ['Middle School', 'MIDDLE_SCHOOL'],
  ['Secondary', 'SECONDARY'],
  ['Senior Secondary', 'SENIOR_SECONDARY'],
  ['Academic Department', 'ACADEMIC'],
  ['Examination Department', 'EXAMINATION'],
  ['Administration', 'ADMINISTRATION'],
  ['Accounts', 'ACCOUNTS'],
  ['Admissions', 'ADMISSIONS'],
  ['Sports', 'SPORTS'],
  ['Library', 'LIBRARY'],
  ['Computer Laboratory', 'COMPUTER_LAB'],
  ['Science Laboratory', 'SCIENCE_LAB'],
  ['Transport', 'TRANSPORT'],
  ['Activities', 'ACTIVITIES']
];

async function seed() {
  await connectDatabase();

  const director = await Designation.findOneAndUpdate(
    { code: 'DIRECTOR' },
    {
      name: 'Director',
      code: 'DIRECTOR',
      hierarchyLevel: 1,
      permissions: ['*'],
      isProtected: true,
      isActive: true
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  const principal = await Designation.findOneAndUpdate(
    { code: 'PRINCIPAL' },
    {
      name: 'Principal',
      code: 'PRINCIPAL',
      hierarchyLevel: 1,
      permissions: ['*'],
      isProtected: true,
      isActive: true
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const administration = await Department.findOneAndUpdate(
    { code: 'ADMINISTRATION' },
    { name: 'Administration', code: 'ADMINISTRATION', isActive: true },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  for (const [name, code] of initialDepartments) {
    await Department.findOneAndUpdate(
      { code },
      { name, code, isActive: true },
      { upsert: true, setDefaultsOnInsert: true }
    );
  }

  const initialDesignations = [
    ['Vice Principal', 'VICE_PRINCIPAL', 2],
    ['Academic Head', 'ACADEMIC_HEAD', 2],
    ['Administrative Head', 'ADMINISTRATIVE_HEAD', 2],
    ['Academic Coordinator', 'ACADEMIC_COORDINATOR', 3],
    ['Examination Coordinator', 'EXAMINATION_COORDINATOR', 3],
    ['Department Head', 'DEPARTMENT_HEAD', 3],
    ['Subject HOD', 'SUBJECT_HOD', 3],
    ['Admission Coordinator', 'ADMISSION_COORDINATOR', 3],
    ['Class Teacher', 'CLASS_TEACHER', 4],
    ['Subject Teacher', 'SUBJECT_TEACHER', 4],
    ['Examination In-charge', 'EXAMINATION_INCHARGE', 4],
    ['Librarian', 'LIBRARIAN', 4],
    ['Computer Lab In-charge', 'COMPUTER_LAB_INCHARGE', 4],
    ['Laboratory Assistant', 'LABORATORY_ASSISTANT', 4],
    ['Sports In-charge', 'SPORTS_INCHARGE', 4],
    ['Activity In-charge', 'ACTIVITY_INCHARGE', 4],
    ['Office Staff', 'OFFICE_STAFF', 4],
    ['Accountant', 'ACCOUNTANT', 4],
    ['Other authorized staff', 'OTHER_STAFF', 4]
  ];
  for (const [name, code, hierarchyLevel] of initialDesignations) {
    await Designation.findOneAndUpdate(
      { code },
      { name, code, hierarchyLevel, isProtected: false, isActive: true },
      { upsert: true, setDefaultsOnInsert: true }
    );
  }

  const initialCategories = [
    ['Daily Academic Report', 'DAILY'],
    ['Daily Attendance Report', 'DAILY'],
    ['Classroom Observation Report', 'CUSTOM'],
    ['HOD Notebook Cross-Checking Report', 'WEEKLY'],
    ['Syllabus Completion Report', 'WEEKLY'],
    ['Remedial Class Report', 'DAILY'],
    ['Examination Monitoring Report', 'CUSTOM'],
    ['Question Paper Monitoring Report', 'CUSTOM'],
    ['Admission Report', 'DAILY'],
    ['TC Retention Report', 'MONTHLY'],
    ['Daily Fee Collection Report', 'DAILY'],
    ['Discipline Report', 'DAILY'],
    ['Teacher Performance Report', 'MONTHLY'],
    ['Principal Meeting Report', 'CUSTOM'],
    ['Laboratory Report', 'WEEKLY'],
    ['Library Report', 'DAILY'],
    ['Transport Report', 'DAILY'],
    ['Activity Report', 'WEEKLY'],
    ['Administrative Report', 'DAILY'],
    ['Other Report', 'CUSTOM']
  ];
  for (const [name, frequency] of initialCategories) {
    await ReportCategory.findOneAndUpdate(
      { name },
      { name, frequency, isMandatory: false, isActive: true },
      { upsert: true, setDefaultsOnInsert: true }
    );
  }

  async function ensureAdministrator({
    roleName,
    designation,
    employeeId,
    email,
    password
  }) {
    if (!employeeId || !email || !password) {
      throw new Error(`Missing credentials for initial ${roleName}. Set environment variables before seeding.`);
    }
    if (password.length < 8) {
      throw new Error(`Initial ${roleName} password must contain at least 8 characters.`);
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await User.findOneAndUpdate(
      { employeeId: employeeId.toUpperCase() },
      {
        fullName: roleName,
        employeeId: employeeId.toUpperCase(),
        email: email.toLowerCase(),
        mobile: 'NOT_PROVIDED',
        passwordHash,
        designationId: designation.id,
        departmentId: administration.id,
        reportingManagerIds: [],
        accountStatus: 'ACTIVE',
        mustChangePassword: true,
        approvedBy: null,
        approvedAt: new Date()
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  await ensureAdministrator({
    roleName: 'Director',
    designation: director,
    employeeId: env.INITIAL_DIRECTOR_ID,
    email: env.INITIAL_DIRECTOR_EMAIL,
    password: env.INITIAL_DIRECTOR_PASSWORD
  });
  await ensureAdministrator({
    roleName: 'Principal',
    designation: principal,
    employeeId: env.INITIAL_PRINCIPAL_ID,
    email: env.INITIAL_PRINCIPAL_EMAIL,
    password: env.INITIAL_PRINCIPAL_PASSWORD
  });

  console.log('Initial administrator accounts and organization seed data are ready.');
}

seed()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
