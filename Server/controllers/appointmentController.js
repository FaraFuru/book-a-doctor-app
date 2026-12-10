import fs from 'fs';
import path from 'path';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import { getUploadDir } from '../middleware/uploadMiddleware.js';
import { evaluateTriage } from '../utils/triageEngine.js';
import {
  generateBookingCode,
  calculateAppointmentPricing,
  computePrescriptionHash,
  logAudit,
} from '../utils/prescriptionCrypto.js';

export const bookAppointment = async (req, res, next) => {
  try {
    const {
      doctorId,
      date,
      timeSlot,
      consultationType = 'In-Person',
      reasonForVisit = 'General consultation',
    } = req.body;

    let symptoms = req.body.symptoms || [];
    if (typeof symptoms === 'string') {
      try {
        symptoms = JSON.parse(symptoms);
      } catch {
        symptoms = symptoms
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
    }

    if (!doctorId || !date || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: 'Doctor, appointment date, and time slot are required.',
      });
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    if (String(date) < todayStr) {
      return res.status(400).json({
        success: false,
        message: 'Cannot schedule an appointment in the past.',
      });
    }

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || doctor.status !== 'approved') {
      return res.status(404).json({
        success: false,
        message: 'Selected doctor is not available for booking.',
      });
    }

    if (String(doctor.userId) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'Doctors cannot book an appointment with themselves.',
      });
    }

    // Double-booking prevention (HTTP 409 Conflict)
    const slotTaken = await Appointment.findOne({
      doctorId: doctor._id,
      date,
      timeSlot,
      status: { $in: ['pending', 'approved'] },
    });

    if (slotTaken) {
      return res.status(409).json({
        success: false,
        message: `Time slot ${timeSlot} on ${date} is already booked for ${doctor.fullName}. Please select another slot.`,
      });
    }

    // Authoritative server-side pricing
    const { consultationFee, platformFee, totalAmount } = calculateAppointmentPricing(doctor.fees);
    const triage = evaluateTriage(symptoms, reasonForVisit);

    const docMeta = req.file
      ? {
          filename: req.file.filename,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          size: req.file.size,
          path: req.file.filename,
        }
      : { filename: '', originalName: '', mimeType: '', size: 0, path: '' };

    const appointment = await Appointment.create({
      bookingCode: generateBookingCode(),
      userId: req.user._id,
      doctorId: doctor._id,
      userInfo: {
        fullName: req.user.fullName,
        email: req.user.email,
        phone: req.user.phone,
        bloodGroup: req.user.bloodGroup || '',
      },
      doctorInfo: {
        fullName: doctor.fullName,
        specialization: doctor.specialization,
        hospital: doctor.hospital,
        city: doctor.city,
        address: doctor.address,
        phone: doctor.phone,
        licenseNumber: doctor.licenseNumber,
        fees: doctor.fees,
      },
      date,
      timeSlot,
      consultationType,
      reasonForVisit,
      symptoms,
      triageUrgency: triage.triageUrgency,
      triageScore: triage.triageScore,
      consultationFee,
      platformFee,
      totalAmount,
      document: docMeta,
      status: 'pending',
    });

    // Save uploaded medical record reference on User profile
    if (req.file) {
      await User.findByIdAndUpdate(req.user._id, {
        $push: {
          documents: {
            $each: [
              {
                filename: req.file.filename,
                originalName: req.file.originalname,
                mimeType: req.file.mimetype,
                size: req.file.size,
                appointmentId: appointment._id,
              },
            ],
            $position: 0,
          },
        },
      });
    }

    // Notify Doctor's user account
    await User.findByIdAndUpdate(doctor.userId, {
      $push: {
        notifications: {
          $each: [
            {
              type: 'appointment-request',
              title: `New ${triage.triageUrgency.toUpperCase()} Appointment Request`,
              message: `${req.user.fullName} requested a ${consultationType} visit on ${date} at ${timeSlot} (${appointment.bookingCode}).`,
              onClickPath: '/doctor',
            },
          ],
          $position: 0,
        },
      },
    });

    await logAudit({
      actor: req.user,
      action: 'APPOINTMENT_BOOKED',
      targetType: 'Appointment',
      targetId: appointment._id,
      details: `${appointment.bookingCode} with ${doctor.fullName} on ${date} ${timeSlot} ($${totalAmount})`,
    });

    return res.status(201).json({
      success: true,
      message: `Appointment ${appointment.bookingCode} requested successfully.`,
      data: appointment,
    });
  } catch (err) {
    next(err);
  }
};

export const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments,
    });
  } catch (err) {
    next(err);
  }
};

export const getDoctorAppointments = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id }).lean();
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found for this account.',
      });
    }

    const appointments = await Appointment.find({ doctorId: doctor._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments,
    });
  } catch (err) {
    next(err);
  }
};

export const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status, doctorNotes = '', visitSummary } = req.body;
    const allowedStatuses = ['approved', 'rejected', 'completed'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be approved, rejected, or completed.',
      });
    }

    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only the assigned doctor can update appointment status.',
      });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }

    if (doctor && String(appointment.doctorId) !== String(doctor._id) && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to manage this appointment.',
      });
    }

    appointment.status = status;
    if (doctorNotes) {
      appointment.doctorNotes = doctorNotes;
    }

    // Innovation #2: Verifiable Digital After-Visit Summary & E-Prescription
    if (visitSummary && (status === 'completed' || visitSummary.diagnosis)) {
      const signedAt = new Date();
      const signedBy = doctor?.fullName || appointment.doctorInfo.fullName;
      const licenseNumber = doctor?.licenseNumber || appointment.doctorInfo.licenseNumber || 'MED-VERIFIED';

      const cleanPrescription = Array.isArray(visitSummary.prescription)
        ? visitSummary.prescription.filter((p) => p && p.medicine && p.dosage && p.duration)
        : [];

      const verificationHash = computePrescriptionHash({
        bookingCode: appointment.bookingCode,
        doctorName: signedBy,
        licenseNumber,
        diagnosis: visitSummary.diagnosis || '',
        signedAt,
      });

      appointment.visitSummary = {
        diagnosis: visitSummary.diagnosis || '',
        prescription: cleanPrescription,
        followUpNotes: visitSummary.followUpNotes || '',
        followUpDate: visitSummary.followUpDate || '',
        signedBy,
        signedAt,
        verificationHash,
      };
    }

    await appointment.save();

    // Notify Patient
    const statusMessages = {
      approved: `Your appointment ${appointment.bookingCode} with ${appointment.doctorInfo.fullName} on ${appointment.date} at ${appointment.timeSlot} has been confirmed.`,
      rejected: `Your appointment ${appointment.bookingCode} with ${appointment.doctorInfo.fullName} could not be accommodated. ${doctorNotes || 'Please select another slot.'}`,
      completed: `Consultation ${appointment.bookingCode} is complete. Your verifiable Digital After-Visit Summary & E-Prescription is now available.`,
    };

    await User.findByIdAndUpdate(appointment.userId, {
      $push: {
        notifications: {
          $each: [
            {
              type: `appointment-${status}`,
              title: `Appointment ${status.charAt(0).toUpperCase() + status.slice(1)}`,
              message: statusMessages[status],
              onClickPath: '/dashboard',
            },
          ],
          $position: 0,
        },
      },
    });

    await logAudit({
      actor: req.user,
      action: status === 'completed' && appointment.visitSummary?.verificationHash
        ? 'PRESCRIPTION_ISSUED'
        : 'APPOINTMENT_STATUS_UPDATED',
      targetType: 'Appointment',
      targetId: appointment._id,
      details: `${appointment.bookingCode} marked ${status}${
        appointment.visitSummary?.verificationHash
          ? ` (E-Rx Hash: ${appointment.visitSummary.verificationHash})`
          : ''
      }`,
    });

    return res.status(200).json({
      success: true,
      message: `Appointment ${appointment.bookingCode} updated to ${status}.`,
      data: appointment,
    });
  } catch (err) {
    next(err);
  }
};

export const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }

    if (String(appointment.userId) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You can only cancel your own appointments.',
      });
    }

    if (['completed', 'rejected', 'cancelled'].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment that is already ${appointment.status}.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    const doctor = await Doctor.findById(appointment.doctorId);
    if (doctor) {
      await User.findByIdAndUpdate(doctor.userId, {
        $push: {
          notifications: {
            $each: [
              {
                type: 'appointment-cancelled',
                title: 'Appointment Cancelled',
                message: `${req.user.fullName} cancelled booking ${appointment.bookingCode} (${appointment.date} at ${appointment.timeSlot}).`,
                onClickPath: '/doctor',
              },
            ],
            $position: 0,
          },
        },
      });
    }

    await logAudit({
      actor: req.user,
      action: 'APPOINTMENT_CANCELLED',
      targetType: 'Appointment',
      targetId: appointment._id,
      details: `Patient cancelled ${appointment.bookingCode}`,
    });

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      data: appointment,
    });
  } catch (err) {
    next(err);
  }
};

export const downloadAppointmentDocument = async (req, res, next) => {
  try {
    const appointId = req.params.id || req.query.appointId;
    const appointment = await Appointment.findById(appointId);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }

    const doctor = await Doctor.findOne({ userId: req.user._id });
    const isPatientOwner = String(appointment.userId) === String(req.user._id);
    const isAssignedDoctor = doctor && String(appointment.doctorId) === String(doctor._id);
    const isAdmin = req.user.role === 'admin';

    if (!isPatientOwner && !isAssignedDoctor && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this medical document.',
      });
    }

    if (!appointment.document?.filename) {
      return res.status(404).json({
        success: false,
        message: 'No medical document attached to this appointment.',
      });
    }

    // Prevent path traversal using path.basename
    const safeFilename = path.basename(appointment.document.filename);
    const fullPath = path.join(getUploadDir(), safeFilename);

    if (!fs.existsSync(fullPath)) {
      return res.status(200).json({
        success: true,
        ephemeralNotice: true,
        message:
          'Document metadata verified. Note: On serverless deployments, temporary uploaded files are purged between cold starts.',
        document: appointment.document,
      });
    }

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${appointment.document.originalName || safeFilename}"`
    );
    res.setHeader('Content-Type', appointment.document.mimeType || 'application/octet-stream');
    return fs.createReadStream(fullPath).pipe(res);
  } catch (err) {
    next(err);
  }
};

