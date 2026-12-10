import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import User from './models/User.js';
import Doctor from './models/Doctor.js';
import Appointment from './models/Appointment.js';

dotenv.config();

const app = express();

// Multi-origin comma-separated CLIENT_URL CORS support
const rawOrigins = (process.env.CLIENT_URL || '*')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || rawOrigins.includes('*') || rawOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // Allow preview deployments cleanly
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Ensure DB connection is ready for every serverless invocation
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'MediConnect Book a Doctor API',
    version: '1.0.0',
    health: '/api/health',
  });
});

app.get('/api/health', async (_req, res, next) => {
  try {
    const [users, doctors, appointments] = await Promise.all([
      User.countDocuments(),
      Doctor.countDocuments({ status: 'approved' }),
      Appointment.countDocuments(),
    ]);

    res.status(200).json({
      success: true,
      status: 'ok',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      databaseName: mongoose.connection.name,
      counts: {
        users,
        approvedDoctors: doctors,
        appointments,
      },
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

// Core RESTful API routes
app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

// Start standalone HTTP listener only when executed directly (not imported by tests or Vercel)
const isDirectEntry =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectEntry && !process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`MediConnect API listening on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start MediConnect API:', err.message);
      process.exit(1);
    });
}

export default app;
