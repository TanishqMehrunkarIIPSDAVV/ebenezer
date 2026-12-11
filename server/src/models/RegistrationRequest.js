import mongoose from 'mongoose';

const registrationRequestSchema = new mongoose.Schema({
  applicantDetails: {
    fullName: { type: String, required: true },
    employeeId: { type: String, required: true, uppercase: true },
    email: { type: String, required: true, lowercase: true },
    mobile: { type: String, required: true },
    profileImage: { type: String, default: null },
    reason: { type: String, required: true }
  },
  passwordHash: { type: String, required: true, select: false },
  requestedDesignationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Designation', required: true },
  requestedDepartmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  proposedManagerIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', default: [] }],
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'],
    default: 'PENDING'
  },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
  reviewRemarks: { type: String, default: '' }
}, { timestamps: true });

registrationRequestSchema.index({ 'applicantDetails.employeeId': 1 });
registrationRequestSchema.index({ status: 1, createdAt: -1 });

export const RegistrationRequest = mongoose.model('RegistrationRequest', registrationRequestSchema);
