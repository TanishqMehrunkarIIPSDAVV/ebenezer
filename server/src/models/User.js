import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  employeeId: { type: String, required: true, unique: true, uppercase: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  mobile: { type: String, required: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  designationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Designation', required: true },
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  reportingManagerIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  profileImage: { type: String, default: null },
  accountStatus: {
    type: String,
    enum: ['PENDING', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED'],
    default: 'PENDING'
  },
  mustChangePassword: { type: Boolean, default: false },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  approvedAt: { type: Date, default: null },
  lastLogin: { type: Date, default: null }
}, { timestamps: true });

userSchema.index({ designationId: 1, departmentId: 1, accountStatus: 1 });

export const User = mongoose.model('User', userSchema);
