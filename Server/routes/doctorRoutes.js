import express from 'express';
import {
  getSymptomCatalog,
  getApprovedDoctors,
  recommendDoctors,
  getDoctorById,
  applyAsDoctor,
  getMyDoctorProfile,
  updateMyDoctorProfile,
  getDoctorAnalytics,
} from '../controllers/doctorController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getApprovedDoctors);
router.get('/symptoms', getSymptomCatalog);
router.post('/recommend', recommendDoctors);
router.post('/apply', protect, applyAsDoctor);
router.get('/me/profile', protect, getMyDoctorProfile);
router.put('/me/profile', protect, authorize('doctor', 'admin'), updateMyDoctorProfile);
router.get('/me/analytics', protect, authorize('doctor', 'admin'), getDoctorAnalytics);
router.get('/:id', getDoctorById);

export default router;

