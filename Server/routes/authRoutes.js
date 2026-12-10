import express from 'express';
import {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  logoutUser,
  markNotificationsRead,
  clearNotifications,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', protect, getMe);
router.post('/getuserdata', protect, getMe);
router.put('/profile', protect, updateProfile);
router.post('/logout', protect, logoutUser);
router.post('/notifications/mark-read', protect, markNotificationsRead);
router.delete('/notifications', protect, clearNotifications);

export default router;

