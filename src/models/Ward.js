import mongoose from 'mongoose';

const wardSchema = new mongoose.Schema(
  {
    wardNumber: { type: String, required: true, trim: true },
    attachedWard: { type: String, trim: true, default: '' },
    district: { type: mongoose.Schema.Types.ObjectId, ref: 'District', required: true },
    panchayat: { type: mongoose.Schema.Types.ObjectId, ref: 'Panchayat', required: true },
    pollingCenter: { type: mongoose.Schema.Types.ObjectId, ref: 'PollingCenter', default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

wardSchema.index({ wardNumber: 1, panchayat: 1 }, { unique: true });

export default mongoose.model('Ward', wardSchema);
