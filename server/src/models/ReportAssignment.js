import mongoose from 'mongoose';

const reportAssignmentSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'ReportCategory', required: true },
  reportingPeriod: { type: String, required: true },
  dueAt: { type: Date, required: true },
  gracePeriod: { type: Number, default: 0 },
  submissionStatus: {
    type: String,
    enum: ['PENDING', 'SUBMITTED', 'OVERDUE', 'CORRECTED', 'ACCEPTED'],
    default: 'PENDING'
  },
  reportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Report', default: null }
}, { timestamps: true });

reportAssignmentSchema.index({ employeeId: 1, categoryId: 1, reportingPeriod: 1 }, { unique: true });

export const ReportAssignment = mongoose.model('ReportAssignment', reportAssignmentSchema);
