import mongoose from 'mongoose';

const villageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, trim: true, default: '' },
    district: { type: mongoose.Schema.Types.ObjectId, ref: 'District', required: true },
    panchayat: { type: mongoose.Schema.Types.ObjectId, ref: 'Panchayat', required: true },
    block: { type: mongoose.Schema.Types.ObjectId, ref: 'Block', default: null },
    gramPanchayat: { type: mongoose.Schema.Types.ObjectId, ref: 'GramPanchayat', default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

villageSchema.index({ name: 1, panchayat: 1 }, { unique: true });

export default mongoose.model('Village', villageSchema);
