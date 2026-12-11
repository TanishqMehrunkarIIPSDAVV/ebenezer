import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema({
  schoolName: { type: String, default: 'Ebenezer Senior Secondary School, Dewas' },
  schoolLogo: { type: String, default: null },
  academicSession: { type: String, default: '' },
  timezone: { type: String, default: 'Asia/Kolkata' },
  workingDays: [{ type: Number, min: 0, max: 6 }],
  defaultDeadline: { type: String, default: '18:00' },
  maximumUploadSize: { type: Number, default: 10 },
  notificationSettings: { type: mongoose.Schema.Types.Mixed, default: {} },
  retentionSettings: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

export const Setting = mongoose.model('Setting', settingSchema);
