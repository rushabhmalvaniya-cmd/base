const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = ['student', 'mentor', 'guide', 'supervisor', 'admin', 'superadmin'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ROLES, default: 'student' },
    isActive: { type: Boolean, default: true },
    university: { type: String, trim: true, default: '' },
    institutionType: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    pincode: { type: String, trim: true, default: '' },
    collegeEmail: { type: String, trim: true, lowercase: true, default: '' },
    enrollmentNo: { type: String, trim: true, default: '' },
    program: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

// indexes for the user list (filter by role/status, newest first)
userSchema.index({ role: 1, isActive: 1, createdAt: -1 });
userSchema.index({ createdAt: -1, _id: -1 });
userSchema.index({ enrollmentNo: 1 });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

const User = mongoose.model('User', userSchema);
User.ROLES = ROLES;
module.exports = User;