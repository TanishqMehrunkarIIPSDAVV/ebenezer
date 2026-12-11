import mongoose from 'mongoose';

const reportCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  description: { type: String, default: '' },
  assignedDesignations: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Designation' }],
  assignedDepartments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Department' }],
  assignedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  frequency: { type: String, enum: ['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM', 'ONE_TIME'], required: true },
  deadline: { type: String, default: '18:00' },
  workingDays: [{ type: Number, min: 0, max: 6 }],
  isMandatory: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export const ReportCategory = mongoose.model('ReportCategory', reportCategorySchema);
