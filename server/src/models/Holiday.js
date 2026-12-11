import mongoose from 'mongoose';

const holidaySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  date: { type: Date, required: true },
  applicableDepartments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: [] }]
}, { timestamps: true });

holidaySchema.index({ date: 1 });

export const Holiday = mongoose.model('Holiday', holidaySchema);
