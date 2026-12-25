import mongoose from 'mongoose';

const pollingBoothSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, trim: true, default: '' },
    district: { type: mongoose.Schema.Types.ObjectId, ref: 'District', required: true },
    panchayat: { type: mongoose.Schema.Types.ObjectId, ref: 'Panchayat', required: true },
    pollingCenter: { type: mongoose.Schema.Types.ObjectId, ref: 'PollingCenter', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

pollingBoothSchema.index({ name: 1, pollingCenter: 1 }, { unique: true });

export default mongoose.model('PollingBooth', pollingBoothSchema);
