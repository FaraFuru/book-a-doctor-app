import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Appointment from '../models/Appointment.js';
import AuditLog from '../models/AuditLog.js';
import { logAudit } from '../utils/prescriptionCrypto.js';

export const getAdminAnalytics = async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalDoctors,
      approvedDoctors,
      pendingDoctors,
      totalAppointments,
      bySpecialty,
      byStatus,
      monthlyTrend,
      topDoctors,
      triageDistribution,
      revenueAgg,
    ] = await Promise.all([
      User.countDocuments(),
      Doctor.countDocuments(),
      Doctor.countDocuments({ status: 'approved' }),
      Doctor.countDocuments({ status: 'pending' }),
      Appointment.countDocuments(),
      Appointment.aggregate([
        {
          $group: {
            _id: '$doctorInfo.specialization',
            bookings: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [{ $in: ['$status', ['approved', 'completed']] }, '$totalAmount', 0],
              },
            },
          },
        },
        { $sort: { bookings: -1 } },
      ]),
      Appointment.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Appointment.aggregate([
        {
          $group: {
            _id: { $substr: ['$date', 0, 7] },
            bookings: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [{ $in: ['$status', ['approved', 'completed']] }, '$totalAmount', 0],
              },
            },
            platformRevenue: {
              $sum: {
                $cond: [{ $in: ['$status', ['approved', 'completed']] }, '$platformFee', 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Appointment.aggregate([
        {
          $group: {
            _id: '$doctorInfo.fullName',
            specialization: { $first: '$doctorInfo.specialization' },
            bookings: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [{ $in: ['$status', ['approved', 'completed']] }, '$consultationFee', 0],
              },
            },
          },
        },
        { $sort: { bookings: -1, revenue: -1 } },
        { $limit: 5 },
      ]),
      Appointment.aggregate([
        { $group: { _id: '$triageUrgency', count: { $sum: 1 } } },
      ]),
      Appointment.aggregate([
        { $match: { status: { $in: ['approved', 'completed'] } } },
        {
          $group: {
            _id: null,
            grossVolume: { $sum: '$totalAmount' },
            platformRevenue: { $sum: '$platformFee' },
            completedVisits: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const rev = revenueAgg[0] || { grossVolume: 0, platformRevenue: 0, completedVisits: 0 };

    return res.status(200).json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalDoctors,
          approvedDoctors,
          pendingDoctors,
          totalAppointments,
          completedVisits: rev.completedVisits,
          grossVolume: rev.grossVolume,
          platformRevenue: rev.platformRevenue,
        },
        bySpecialty: bySpecialty.map((s) => ({
          specialty: s._id || 'General',
          bookings: s.bookings,
          revenue: s.revenue,
        })),
        byStatus: byStatus.map((s) => ({
          status: s._id,
          count: s.count,
        })),
        monthlyTrend: monthlyTrend.map((m) => ({
          month: m._id,
          bookings: m.bookings,
          revenue: m.revenue,
          platformRevenue: m.platformRevenue,
        })),
        topDoctors: topDoctors.map((d) => ({
          fullName: d._id,
          specialization: d.specialization,
          bookings: d.bookings,
          revenue: d.revenue,
        })),
        triageDistribution: triageDistribution.map((t) => ({
          urgency: t._id || 'routine',
          count: t.count,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getAllUsers = async (_req, res, next) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (err) {
    next(err);
  }
};

export const toggleUserStatus = async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'Administrators cannot deactivate their own account.',
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    user.isActive = !user.isActive;
    await user.save();

    await logAudit({
      actor: req.user,
      action: user.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      targetType: 'User',
      targetId: user._id,
      details: `${user.email} status set to ${user.isActive ? 'active' : 'inactive'}`,
    });

    return res.status(200).json({
      success: true,
      message: `User ${user.fullName} is now ${user.isActive ? 'active' : 'deactivated'}.`,
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

export const getAllDoctors = async (_req, res, next) => {
  try {
    const doctors = await Doctor.find({}).sort({ createdAt: -1 }).lean();
    // Surface pending applications first for admin review
    const order = { pending: 0, approved: 1, rejected: 2 };
    doctors.sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3));

    return res.status(200).json({
      success: true,
      count: doctors.length,
      data: doctors,
    });
  } catch (err) {
    next(err);
  }
};

export const updateDoctorStatus = async (req, res, next) => {
  try {
    const doctorId = req.params.id || req.body.doctorId;
    const status = req.body.status;

    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be approved, rejected, or pending.',
      });
    }

    const doctor = await Doctor.findByIdAndUpdate(
      doctorId,
      { status },
      { new: true, runValidators: true }
    );

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor record not found.' });
    }

    const user = await User.findById(doctor.userId);
    if (user) {
      if (status === 'approved') {
        user.isDoctor = true;
        if (user.role !== 'admin') user.role = 'doctor';
      } else {
        user.isDoctor = false;
        if (user.role === 'doctor') user.role = 'patient';
      }

      user.notifications.unshift({
        type: 'doctor-status',
        title: `Doctor Application ${status === 'approved' ? 'Approved' : 'Updated'}`,
        message:
          status === 'approved'
            ? `Congratulations! Your profile (${doctor.specialization}) is now verified and live on MediConnect.`
            : `Your doctor application status was updated to "${status}". Contact admin for details.`,
        onClickPath: status === 'approved' ? '/doctor' : '/dashboard',
      });
      await user.save();
    }

    await logAudit({
      actor: req.user,
      action: status === 'approved' ? 'DOCTOR_APPROVED' : 'DOCTOR_REJECTED',
      targetType: 'Doctor',
      targetId: doctor._id,
      details: `${doctor.fullName} (${doctor.specialization}) status updated to ${status}`,
    });

    return res.status(200).json({
      success: true,
      message: `Doctor ${doctor.fullName} has been ${status}.`,
      data: doctor,
    });
  } catch (err) {
    next(err);
  }
};

export const getAllAppointmentsAdmin = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }

    const appointments = await Appointment.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments,
    });
  } catch (err) {
    next(err);
  }
};

export const getAuditLogs = async (_req, res, next) => {
  try {
    const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(100).lean();
    return res.status(200).json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (err) {
    next(err);
  }
};

