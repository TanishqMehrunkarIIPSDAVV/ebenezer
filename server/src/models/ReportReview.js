import mongoose from 'mongoose';

const reportReviewSchema = new mongoose.Schema({
  reportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Report', required: true },
  versionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ReportVersion', required: true },
  reviewerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: {
    type: String,
    enum: ['UNDER_REVIEW', 'ACCEPTED', 'CORRECTION_REQUIRED', 'REJECTED'],
    required: true
  },
  remarks: { type: String, default: '' }
}, { timestamps: true });

reportReviewSchema.index({ reportId: 1, createdAt: -1 });

export const ReportReview = mongoose.model('ReportReview', reportReviewSchema);
