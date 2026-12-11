import mongoose from 'mongoose';

const reportTemplateSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'ReportCategory', required: true },
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
  gridFsFileId: { type: mongoose.Schema.Types.ObjectId, required: true },
  version: { type: Number, default: 1, min: 1 },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export const ReportTemplate = mongoose.model('ReportTemplate', reportTemplateSchema);
