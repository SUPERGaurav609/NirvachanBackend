import mongoose from 'mongoose';

const bulkUploadSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
    filePath: { type: String, required: true },
    fileSize: { type: Number, default: 0 },
    district: { type: mongoose.Schema.Types.ObjectId, ref: 'District', default: null },
    panchayat: { type: mongoose.Schema.Types.ObjectId, ref: 'Panchayat', default: null },
    village: { type: mongoose.Schema.Types.ObjectId, ref: 'Village', default: null },
    extractedPages: { type: Number, default: 0 },
    extractedTextPreview: { type: String, default: '' },
    recordsImported: { type: Number, default: 0 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export default mongoose.model('BulkUpload', bulkUploadSchema);
