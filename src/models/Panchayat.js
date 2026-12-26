import mongoose from 'mongoose';

const panchayatSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, trim: true, default: '' },
    district: { type: mongoose.Schema.Types.ObjectId, ref: 'District', required: true },
    signature: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

panchayatSchema.index({ name: 1, district: 1 }, { unique: true });

export default mongoose.model('Panchayat', panchayatSchema);
