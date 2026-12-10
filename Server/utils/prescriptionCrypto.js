import crypto from 'crypto';
import AuditLog from '../models/AuditLog.js';

/**
 * Generates an authoritative booking reference code (e.g., MC-2026-4829)
 */
export const generateBookingCode = () => {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(10000, 99999);
  return `MC-${year}-${suffix}`;
};

/**
 * MediConnect Clinical Innovation #2:
 * Computes a deterministic SHA-256 verification digest for signed Digital E-Prescriptions
 */
export const computePrescriptionHash = ({ bookingCode, doctorName, licenseNumber, diagnosis, signedAt }) => {
  const payload = [
    bookingCode || '',
    doctorName || '',
    licenseNumber || '',
    diagnosis || '',
    signedAt ? new Date(signedAt).toISOString() : '',
  ].join('|');

  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 16).toUpperCase();
};

/**
 * Authoritative server-side appointment fee calculation
 */
export const calculateAppointmentPricing = (doctorFee) => {
  const consultationFee = Math.max(0, Math.round(Number(doctorFee) || 0));
  const platformFee = Math.max(5, Math.round(consultationFee * 0.08));
  const totalAmount = consultationFee + platformFee;
  return { consultationFee, platformFee, totalAmount };
};

/**
 * Appends an immutable entry to the governance AuditLog collection
 */
export const logAudit = async ({ actor, action, targetType, targetId = '', details = '' }) => {
  try {
    await AuditLog.create({
      actorId: actor?._id,
      actorName: actor?.fullName || 'System',
      actorRole: actor?.role || 'system',
      action,
      targetType,
      targetId: String(targetId || ''),
      details,
    });
  } catch (err) {
    console.error('Audit log write warning:', err.message);
  }
};

