import express from 'express';
import {
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  cancelAppointment,
  downloadAppointmentDocument,
} from '../controllers/appointmentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadMedicalDoc } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.post('/', protect, uploadMedicalDoc.single('document'), bookAppointment);
router.get('/my', protect, getMyAppointments);
router.get('/doctor', protect, authorize('doctor', 'admin'), getDoctorAppointments);
router.patch('/:id/status', protect, authorize('doctor', 'admin'), updateAppointmentStatus);
router.patch('/:id/cancel', protect, cancelAppointment);
router.get('/:id/document', protect, downloadAppointmentDocument);

export default router;

