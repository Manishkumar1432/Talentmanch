const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, unique: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  qualification: { type: String, required: true, trim: true, maxlength: 160 },
  address: {
    town: { type: String, default: '', trim: true, maxlength: 100 },
    district: { type: String, default: '', trim: true, maxlength: 100 },
    state: { type: String, default: '', trim: true, maxlength: 100 },
    pincode: { type: String, default: '', trim: true, maxlength: 10 },
    landmark: { type: String, default: '', trim: true, maxlength: 160 },
  },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ['student', 'teacher'], required: true, immutable: true },
  photoUrl: { type: String, default: '' },
  photoData: { type: Buffer, select: false },
  photoMimeType: { type: String, default: '' },
  resumeUrl: { type: String, default: '' },
  resumePdf: { type: Buffer, select: false },
  resumeName: { type: String, default: '' },
  passwordResetToken: { type: String, select: false },
  passwordResetExpires: { type: Date, select: false },
  passwordResetAttempts: { type: Number, select: false },
}, { timestamps: true, versionKey: false });

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);