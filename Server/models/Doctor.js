import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    fullName: {
      type: String,
      required: [true, 'Doctor full name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone is required'],
      trim: true,
    },
    hospital: {
      type: String,
      required: [true, 'Hospital or clinic name is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Clinic address is required'],
      trim: true,
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
    },
    qualifications: {
      type: String,
      default: 'MD, Board Certified',
      trim: true,
    },
    licenseNumber: {
      type: String,
      default: 'MED-2026-0000',
      trim: true,
    },
    experience: {
      type: Number,
      required: [true, 'Years of experience is required'],
      min: [0, 'Experience cannot be negative'],
    },
    fees: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: [10, 'Consultation fee must be at least $10'],
    },
    timings: {
      start: { type: String, required: true, default: '09:00' },
      end: { type: String, required: true, default: '17:00' },
    },
    availableSlots: {
      type: [String],
      default: ['09:00', '10:00', '11:00', '13:30', '15:00', '16:30'],
    },
    consultationTypes: {
      type: [String],
      enum: ['In-Person', 'Telehealth'],
      default: ['In-Person', 'Telehealth'],
    },
    languages: {
      type: [String],
      default: ['English'],
    },
    bio: {
      type: String,
      default: 'Dedicated healthcare specialist focused on patient-centered clinical care.',
    },
    avatar: {
      type: String,
      default: '',
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

doctorSchema.index({ specialization: 1, status: 1 });
doctorSchema.index({ city: 1, status: 1 });

const Doctor = mongoose.model('Doctor', doctorSchema);
export default Doctor;

