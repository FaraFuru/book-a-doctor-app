import dns from 'dns';
import mongoose from 'mongoose';

let cachedPromise = null;

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cachedPromise) {
    return cachedPromise;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI environment variable is not defined');
  }

  // Windows local SRV DNS resolution fix for MongoDB Atlas
  if (!process.env.VERCEL && uri.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  cachedPromise = mongoose
    .connect(uri, {
      family: 4,
      serverSelectionTimeoutMS: 20000,
    })
    .then((conn) => {
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn.connection;
    })
    .catch((err) => {
      cachedPromise = null;
      console.error('MongoDB connection error:', err.message);
      throw err;
    });

  return cachedPromise;
};

export default connectDB;

