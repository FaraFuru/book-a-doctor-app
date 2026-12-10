import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import { logAudit } from '../utils/prescriptionCrypto.js';

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

const sanitizeUser = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  role: user.role,
  isDoctor: user.isDoctor,
  avatar: user.avatar,
  dateOfBirth: user.dateOfBirth,
  bloodGroup: user.bloodGroup,
  allergies: user.allergies,
  emergencyContact: user.emergencyContact,
  notifications: user.notifications || [],
  seenNotifications: user.seenNotifications || [],
  documents: user.documents || [],
  isActive: user.isActive,
  createdAt: user.createdAt,
});

export const registerUser = async (req, res, next) => {
  try {
    const { fullName, email, password, phone, bloodGroup = '', allergies = 'None reported' } = req.body;

    if (!fullName || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email, password, and phone number are required.',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    // Enforce least-privilege: public registrations always start as 'patient'.
    // Users seeking doctor privileges apply via POST /api/doctors/apply for Admin verification.
    const user = await User.create({
      fullName,
      email: String(email).toLowerCase().trim(),
      password,
      phone,
      role: 'patient',
      isDoctor: false,
      bloodGroup,
      allergies,
      notifications: [
        {
          type: 'welcome',
          title: 'Welcome to MediConnect',
          message: 'Browse verified specialists, run Smart Symptom Triage, or book your first consultation.',
          onClickPath: '/dashboard',
        },
      ],
    });

    await logAudit({
      actor: user,
      action: 'USER_REGISTERED',
      targetType: 'User',
      targetId: user._id,
      details: `New patient account registered (${user.email})`,
    });

    const token = signToken(user._id);
    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact hospital administration.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const doctorProfile = await Doctor.findOne({ userId: user._id }).lean();
    const token = signToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: sanitizeUser(user),
      doctorApplication: doctorProfile || null,
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const doctorProfile = await Doctor.findOne({ userId: req.user._id }).lean();

    return res.status(200).json({
      success: true,
      user: sanitizeUser(user),
      doctorApplication: doctorProfile || null,
    });
  } catch (err) {
    next(err);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = ['fullName', 'phone', 'dateOfBirth', 'bloodGroup', 'allergies', 'emergencyContact'];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

export const logoutUser = async (_req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

export const markNotificationsRead = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const unread = user.notifications || [];
    user.seenNotifications = [...unread, ...(user.seenNotifications || [])].slice(0, 50);
    user.notifications = [];
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

export const clearNotifications = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (req.query.all === 'true') {
      user.notifications = [];
    }
    user.seenNotifications = [];
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Read notifications cleared.',
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

