import mongoose from 'mongoose';

const designationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  description: { type: String, default: '' },
  hierarchyLevel: { type: Number, required: true, min: 1, max: 10 },
  permissions: [{ type: String, trim: true }],
  isProtected: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

designationSchema.index({ hierarchyLevel: 1, isActive: 1 });

export const Designation = mongoose.model('Designation', designationSchema);
