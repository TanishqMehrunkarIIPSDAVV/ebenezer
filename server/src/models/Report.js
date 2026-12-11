import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  reportNumber: { type: String, required: true, unique: true },
  title: { type: String, required: true, trim: true },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'ReportCategory', required: true },
  assignmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'ReportAssignment', default: null },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  reportDate: { type: Date, required: true },
  reportingPeriod: { type: String, required: true },
  description: { type: String, default: '' },
  currentVersionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ReportVersion', default: null },
  status: {
    type: String,
    enum: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'CORRECTION_REQUIRED', 'REJECTED', 'RESUBMITTED'],
    default: 'DRAFT'
  },
  submittedAt: { type: Date, default: null },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null }
}, { timestamps: true });

reportSchema.index({ submittedBy: 1, categoryId: 1, reportingPeriod: 1, status: 1 });
reportSchema.index({ departmentId: 1, status: 1, createdAt: -1 });

export const Report = mongoose.model('Report', reportSchema);
