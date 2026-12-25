import mongoose from 'mongoose';

const pollingCenterSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, trim: true, default: '' },
    district: { type: mongoose.Schema.Types.ObjectId, ref: 'District', required: true },
    block: { type: mongoose.Schema.Types.ObjectId, ref: 'Block', default: null },
    panchayat: { type: mongoose.Schema.Types.ObjectId, ref: 'Panchayat', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

pollingCenterSchema.index({ name: 1, panchayat: 1 }, { unique: true });

export default mongoose.model('PollingCenter', pollingCenterSchema);
