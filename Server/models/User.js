import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const notificationItemSchema = new mongoose.Schema(
  {
    type: { type: String, required: true, default: 'info' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    onClickPath: { type: String, default: '/dashboard' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const documentItemSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, default: 'application/octet-stream' },
    size: { type: Number, default: 0 },
    appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      set(val) {
        if (!val || typeof val !== 'string') return val;
        return val
          .trim()
          .split(/\s+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
      },
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    role: {
      type: String,
      enum: ['patient', 'doctor', 'admin'],
      default: 'patient',
    },
    isDoctor: {
      type: Boolean,
      default: false,
    },
    avatar: {
      type: String,
      default: '',
    },
    dateOfBirth: {
      type: String,
      default: '',
    },
    bloodGroup: {
      type: String,
      enum: ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      default: '',
    },
    allergies: {
      type: String,
      default: 'None reported',
    },
    emergencyContact: {
      type: String,
      default: '',
    },
    notifications: {
      type: [notificationItemSchema],
      default: [],
    },
    seenNotifications: {
      type: [notificationItemSchema],
      default: [],
    },
    documents: {
      type: [documentItemSchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;

