import mongoose from 'mongoose';

const nirvachanDataSchema = new mongoose.Schema(
  {
    voterName: { type: String, required: true, trim: true },
    relativeName: { type: String, trim: true, default: '' },
    relationType: {
      type: String,
      enum: ['Father', 'Husband', 'Mother', 'Other'],
      default: 'Father',
    },
    age: { type: Number, min: 18, max: 120, default: 18 },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Male' },
    epicNumber: { type: String, trim: true, uppercase: true, default: '' },
    houseNumber: { type: String, trim: true, default: '' },
    mobile: { type: String, trim: true, default: '' },
    actionType: {
      type: String,
      enum: ['NEW_ADD', 'MARRIED_REMOVE', 'DIE_REMOVE', 'BULK_IMPORT'],
      required: true,
    },
    remarks: { type: String, trim: true, default: '' },
    district: { type: mongoose.Schema.Types.ObjectId, ref: 'District', required: true },
    block: { type: mongoose.Schema.Types.ObjectId, ref: 'Block', default: null },
    gramPanchayat: { type: mongoose.Schema.Types.ObjectId, ref: 'GramPanchayat', default: null },
    panchayat: { type: mongoose.Schema.Types.ObjectId, ref: 'Panchayat', required: true },
    pollingCenter: { type: mongoose.Schema.Types.ObjectId, ref: 'PollingCenter', default: null },
    pollingBooth: { type: mongoose.Schema.Types.ObjectId, ref: 'PollingBooth', default: null },
    ward: { type: mongoose.Schema.Types.ObjectId, ref: 'Ward', default: null },
    attachedWard: { type: String, trim: true, default: '' },
    village: { type: mongoose.Schema.Types.ObjectId, ref: 'Village', default: null },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('NirvachanData', nirvachanDataSchema);
