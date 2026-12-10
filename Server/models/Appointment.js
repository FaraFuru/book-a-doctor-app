import mongoose from 'mongoose';

const prescriptionItemSchema = new mongoose.Schema(
  {
    medicine: { type: String, required: true, trim: true },
    dosage: { type: String, required: true, trim: true },
    duration: { type: String, required: true, trim: true },
    instructions: { type: String, default: 'Take as directed' },
  },
  { _id: false }
);

const appointmentSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    userInfo: {
      fullName: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, default: '' },
      bloodGroup: { type: String, default: '' },
    },
    doctorInfo: {
      fullName: { type: String, required: true },
      specialization: { type: String, required: true },
      hospital: { type: String, default: '' },
      city: { type: String, default: '' },
      address: { type: String, default: '' },
      phone: { type: String, default: '' },
      licenseNumber: { type: String, default: '' },
      fees: { type: Number, required: true },
    },
    date: {
      type: String,
      required: [true, 'Appointment date is required'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Appointment time slot is required'],
    },
    consultationType: {
      type: String,
      enum: ['In-Person', 'Telehealth'],
      default: 'In-Person',
    },
    reasonForVisit: {
      type: String,
      default: 'General consultation',
      trim: true,
    },
    symptoms: {
      type: [String],
      default: [],
    },
    triageUrgency: {
      type: String,
      enum: ['routine', 'moderate', 'urgent'],
      default: 'routine',
    },
    triageScore: {
      type: Number,
      default: 25,
      min: 0,
      max: 100,
    },
    consultationFee: {
      type: Number,
      required: true,
      min: 0,
    },
    platformFee: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    document: {
      filename: { type: String, default: '' },
      originalName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      size: { type: Number, default: 0 },
      path: { type: String, default: '' },
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'completed', 'rejected', 'cancelled'],
      default: 'pending',
    },
    doctorNotes: {
      type: String,
      default: '',
    },
    visitSummary: {
      diagnosis: { type: String, default: '' },
      prescription: { type: [prescriptionItemSchema], default: [] },
      followUpNotes: { type: String, default: '' },
      followUpDate: { type: String, default: '' },
      signedBy: { type: String, default: '' },
      signedAt: { type: Date },
      verificationHash: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });
appointmentSchema.index({ userId: 1, createdAt: -1 });
appointmentSchema.index({ status: 1, createdAt: -1 });

const Appointment = mongoose.model('Appointment', appointmentSchema);
export default Appointment;

