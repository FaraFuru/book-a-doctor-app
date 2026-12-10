import fs from 'fs';
import os from 'os';
import path from 'path';
import multer from 'multer';

// Serverless-safe upload directory (uses os.tmpdir() on Vercel's read-only filesystem)
export const getUploadDir = () => {
  const dir = process.env.VERCEL
    ? path.join(os.tmpdir(), 'mediconnect-uploads')
    : path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
};

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    try {
      cb(null, getUploadDir());
    } catch (err) {
      cb(err);
    }
  },
  filename(_req, file, cb) {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const allowedMimeTypes = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'text/plain',
]);

const fileFilter = (_req, file, cb) => {
  if (allowedMimeTypes.has(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error('Unsupported file format. Please upload PDF, PNG, JPG, WEBP, or TXT.');
    err.statusCode = 400;
    cb(err, false);
  }
};

export const uploadMedicalDoc = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
});

