import express from 'express';
import {
  getAdminAnalytics,
  getAllUsers,
  toggleUserStatus,
  getAllDoctors,
  updateDoctorStatus,
  getAllAppointmentsAdmin,
  getAuditLogs,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/analytics', getAdminAnalytics);
router.get('/users', getAllUsers);
router.get('/getallusers', getAllUsers);
router.patch('/users/:id/toggle', toggleUserStatus);
router.get('/doctors', getAllDoctors);
router.get('/getalldoctors', getAllDoctors);
router.patch('/doctors/:id/status', updateDoctorStatus);
router.post('/getapprove', (req, res, next) => {
  req.body.status = 'approved';
  return updateDoctorStatus(req, res, next);
});
router.post('/getreject', (req, res, next) => {
  req.body.status = 'rejected';
  return updateDoctorStatus(req, res, next);
});
router.get('/appointments', getAllAppointmentsAdmin);
router.get('/getallAppointmentsAdmin', getAllAppointmentsAdmin);
router.get('/audit-logs', getAuditLogs);

export default router;

