import mongoose from 'mongoose';

const gramPanchayatSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, trim: true, default: '' },
    district: { type: mongoose.Schema.Types.ObjectId, ref: 'District', required: true },
    panchayat: { type: mongoose.Schema.Types.ObjectId, ref: 'Panchayat', default: null },
    block: { type: mongoose.Schema.Types.ObjectId, ref: 'Block', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

gramPanchayatSchema.index({ name: 1, block: 1 }, { unique: true });

export default mongoose.model('GramPanchayat', gramPanchayatSchema);
