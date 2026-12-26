import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    phone: { type: String, trim: true, default: '' },
    role: { type: String, enum: ['admin', 'panchayat'], required: true },
    // For Panchayat-level employees
    district: { type: mongoose.Schema.Types.ObjectId, ref: 'District', default: null },
    panchayat: { type: mongoose.Schema.Types.ObjectId, ref: 'Panchayat', default: null },
    employeeCode: { type: String, trim: true, default: '' },
    signature: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || this.role === 'panchayat') return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (this.role === 'panchayat' && !this.password.startsWith('$2')) {
    return this.password === candidatePassword;
  }
  return bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model('User', userSchema);
