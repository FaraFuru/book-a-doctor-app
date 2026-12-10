import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import {
  SYMPTOM_CATALOG,
  evaluateTriage,
  computeSpecialtyMedians,
  getFeeFairness,
  scoreDoctorForPatient,
} from '../utils/triageEngine.js';
import { logAudit } from '../utils/prescriptionCrypto.js';

export const getSymptomCatalog = (_req, res) => {
  res.status(200).json({
    success: true,
    data: SYMPTOM_CATALOG,
  });
};

export const getApprovedDoctors = async (req, res, next) => {
  try {
    const {
      search = '',
      specialization = '',
      city = '',
      consultationType = '',
      maxFee = '',
      sort = 'rating',
    } = req.query;

    const allApproved = await Doctor.find({ status: 'approved' }).lean();
    const specialtyMedians = computeSpecialtyMedians(allApproved);

    const specialties = [...new Set(allApproved.map((d) => d.specialization))].sort();
    const cities = [...new Set(allApproved.map((d) => d.city))].sort();

    let filtered = allApproved.map((doc) => {
      const median = specialtyMedians[doc.specialization] || doc.fees;
      return {
        ...doc,
        specialtyMedian: median,
        feeFairness: getFeeFairness(doc.fees, median),
      };
    });

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (d) =>
          d.fullName.toLowerCase().includes(q) ||
          d.specialization.toLowerCase().includes(q) ||
          d.hospital.toLowerCase().includes(q) ||
          d.city.toLowerCase().includes(q)
      );
    }

    if (specialization && specialization !== 'All') {
      filtered = filtered.filter((d) => d.specialization === specialization);
    }

    if (city && city !== 'All') {
      filtered = filtered.filter((d) => d.city === city);
    }

    if (consultationType && consultationType !== 'All') {
      filtered = filtered.filter((d) => d.consultationTypes?.includes(consultationType));
    }

    if (maxFee && !Number.isNaN(Number(maxFee))) {
      filtered = filtered.filter((d) => d.fees <= Number(maxFee));
    }

    if (sort === 'fee_asc') {
      filtered.sort((a, b) => a.fees - b.fees);
    } else if (sort === 'fee_desc') {
      filtered.sort((a, b) => b.fees - a.fees);
    } else if (sort === 'experience') {
      filtered.sort((a, b) => b.experience - a.experience);
    } else {
      filtered.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    }

    return res.status(200).json({
      success: true,
      count: filtered.length,
      data: filtered,
      meta: {
        specialties,
        cities,
        specialtyMedians,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const recommendDoctors = async (req, res, next) => {
  try {
    const { symptoms = [], reason = '', city = '', consultationType = '' } = req.body;
    const triage = evaluateTriage(symptoms, reason);

    const allApproved = await Doctor.find({ status: 'approved' }).lean();
    const specialtyMedians = computeSpecialtyMedians(allApproved);

    const scored = allApproved
      .map((doc) => {
        const median = specialtyMedians[doc.specialization] || doc.fees;
        const scoring = scoreDoctorForPatient(doc, triage, { city, consultationType }, median);
        return {
          ...doc,
          ...scoring,
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore || b.rating - a.rating);

    return res.status(200).json({
      success: true,
      triage,
      recommendations: scored.slice(0, 6),
    });
  } catch (err) {
    next(err);
  }
};

export const getDoctorById = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id).lean();
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found.' });
    }

    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const activeBookings = await Appointment.find({
      doctorId: doctor._id,
      date,
      status: { $in: ['pending', 'approved'] },
    })
      .select('timeSlot')
      .lean();

    const bookedSlots = activeBookings.map((b) => b.timeSlot);

    return res.status(200).json({
      success: true,
      data: {
        ...doctor,
        date,
        bookedSlots,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const applyAsDoctor = async (req, res, next) => {
  try {
    const existing = await Doctor.findOne({ userId: req.user._id });
    if (existing && existing.status !== 'rejected') {
      return res.status(409).json({
        success: false,
        message:
          existing.status === 'approved'
            ? 'You are already an approved doctor on MediConnect.'
            : 'Your doctor application is already pending administrator review.',
      });
    }

    const {
      fullName = req.user.fullName,
      email = req.user.email,
      phone = req.user.phone,
      hospital,
      city,
      address,
      specialization,
      qualifications = 'MD, Board Certified',
      licenseNumber = `MED-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      experience,
      fees,
      timings = { start: '09:00', end: '17:00' },
      availableSlots,
      consultationTypes = ['In-Person', 'Telehealth'],
      languages = ['English'],
      bio = '',
    } = req.body;

    if (!hospital || !city || !address || !specialization || experience === undefined || fees === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Hospital, city, address, specialization, experience, and consultation fee are required.',
      });
    }

    const normalizedName = fullName.startsWith('Dr.') ? fullName : `Dr. ${fullName}`;
    const slots =
      Array.isArray(availableSlots) && availableSlots.length > 0
        ? availableSlots
        : ['09:00', '10:00', '11:00', '13:30', '15:00', '16:30'];

    let doctorDoc;
    if (existing && existing.status === 'rejected') {
      doctorDoc = await Doctor.findByIdAndUpdate(
        existing._id,
        {
          fullName: normalizedName,
          email,
          phone,
          hospital,
          city,
          address,
          specialization,
          qualifications,
          licenseNumber,
          experience: Number(experience),
          fees: Number(fees),
          timings,
          availableSlots: slots,
          consultationTypes,
          languages,
          bio,
          status: 'pending',
        },
        { new: true, runValidators: true }
      );
    } else {
      doctorDoc = await Doctor.create({
        userId: req.user._id,
        fullName: normalizedName,
        email,
        phone,
        hospital,
        city,
        address,
        specialization,
        qualifications,
        licenseNumber,
        experience: Number(experience),
        fees: Number(fees),
        timings,
        availableSlots: slots,
        consultationTypes,
        languages,
        bio: bio || `Specialist in ${specialization} practicing at ${hospital}, ${city}.`,
        status: 'pending',
      });
    }

    // Notify all Admins about the new doctor application
    await User.updateMany(
      { role: 'admin' },
      {
        $push: {
          notifications: {
            $each: [
              {
                type: 'doctor-application',
                title: 'New Doctor Application',
                message: `${doctorDoc.fullName} (${doctorDoc.specialization}) applied to join ${doctorDoc.hospital}.`,
                onClickPath: '/admin',
              },
            ],
            $position: 0,
          },
        },
      }
    );

    await logAudit({
      actor: req.user,
      action: 'DOCTOR_APPLIED',
      targetType: 'Doctor',
      targetId: doctorDoc._id,
      details: `${doctorDoc.fullName} submitted credentials (${doctorDoc.specialization}, License: ${doctorDoc.licenseNumber})`,
    });

    return res.status(201).json({
      success: true,
      message: 'Doctor application submitted and sent for administrator review.',
      data: doctorDoc,
    });
  } catch (err) {
    next(err);
  }
};

export const getMyDoctorProfile = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id }).lean();
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'No doctor profile found for this account.',
      });
    }
    return res.status(200).json({ success: true, data: doctor });
  } catch (err) {
    next(err);
  }
};

export const updateMyDoctorProfile = async (req, res, next) => {
  try {
    const allowed = [
      'phone',
      'hospital',
      'city',
      'address',
      'specialization',
      'qualifications',
      'experience',
      'fees',
      'timings',
      'availableSlots',
      'consultationTypes',
      'languages',
      'bio',
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const doctor = await Doctor.findOneAndUpdate({ userId: req.user._id }, updates, {
      new: true,
      runValidators: true,
    });

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Doctor profile updated successfully.',
      data: doctor,
    });
  } catch (err) {
    next(err);
  }
};

export const getDoctorAnalytics = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id }).lean();
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found.' });
    }

    const [statusBreakdown, monthlyTrend, summaryAgg] = await Promise.all([
      Appointment.aggregate([
        { $match: { doctorId: doctor._id } },
        { $group: { _id: '$status', count: { $sum: 1 }, revenue: { $sum: '$consultationFee' } } },
      ]),
      Appointment.aggregate([
        { $match: { doctorId: doctor._id } },
        {
          $group: {
            _id: { $substr: ['$date', 0, 7] },
            appointments: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [{ $in: ['$status', ['approved', 'completed']] }, '$consultationFee', 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Appointment.aggregate([
        { $match: { doctorId: doctor._id } },
        {
          $group: {
            _id: null,
            totalAppointments: { $sum: 1 },
            completedCount: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
            approvedCount: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            pendingCount: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            totalEarnings: {
              $sum: {
                $cond: [{ $in: ['$status', ['approved', 'completed']] }, '$consultationFee', 0],
              },
            },
            uniquePatients: { $addToSet: '$userId' },
          },
        },
      ]),
    ]);

    const summary = summaryAgg[0] || {
      totalAppointments: 0,
      completedCount: 0,
      approvedCount: 0,
      pendingCount: 0,
      totalEarnings: 0,
      uniquePatients: [],
    };

    return res.status(200).json({
      success: true,
      data: {
        overview: {
          totalAppointments: summary.totalAppointments,
          completedCount: summary.completedCount,
          approvedCount: summary.approvedCount,
          pendingCount: summary.pendingCount,
          totalEarnings: summary.totalEarnings,
          uniquePatients: summary.uniquePatients.length,
          rating: doctor.rating,
        },
        statusBreakdown: statusBreakdown.map((item) => ({
          status: item._id,
          count: item.count,
          revenue: item.revenue,
        })),
        monthlyTrend: monthlyTrend.map((item) => ({
          month: item._id,
          appointments: item.appointments,
          revenue: item.revenue,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};

