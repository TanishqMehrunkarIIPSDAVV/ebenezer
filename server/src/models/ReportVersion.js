import mongoose from 'mongoose';

const reportVersionSchema = new mongoose.Schema({
  reportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Report', required: true },
  versionNumber: { type: Number, required: true, min: 1 },
  gridFsFileId: { type: mongoose.Schema.Types.ObjectId, required: true },
  originalFileName: { type: String, required: true },
  fileSize: { type: Number, required: true },
  fileHash: { type: String, required: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  uploadedAt: { type: Date, default: Date.now },
  versionRemarks: { type: String, default: '' }
}, { timestamps: true });

reportVersionSchema.index({ reportId: 1, versionNumber: 1 }, { unique: true });

export const ReportVersion = mongoose.model('ReportVersion', reportVersionSchema);
