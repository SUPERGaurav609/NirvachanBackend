import mongoose from 'mongoose';

const blockSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, trim: true, default: '' },
    district: { type: mongoose.Schema.Types.ObjectId, ref: 'District', required: true },
    panchayat: { type: mongoose.Schema.Types.ObjectId, ref: 'Panchayat', default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

blockSchema.index({ name: 1, district: 1 }, { unique: true });

export default mongoose.model('Block', blockSchema);
