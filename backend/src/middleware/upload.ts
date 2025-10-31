import type { Request } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';
import s3Service from '../services/s3.service.js';

// Audio file filter
const fileFilter = (req: Request, file: any, cb: any) => {
  if (file.mimetype.startsWith('audio/')) {
    cb(null, true);
  } else {
    cb(null, false);
  }
};

// Custom storage for S3 using multer
const s3Storage = multer.memoryStorage();

// Create multer instance with memory storage
// We'll handle S3 upload in the route middleware
export const upload = multer({
  storage: s3Storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max
  }
});

// Middleware to upload from memory to S3
export const uploadToS3 = async (req: Request, res: any, next: any) => {
  if (!req.file) {
    return next();
  }

  try {
    const bucket = env.AWS_TRANSCRIBE_INPUT_BUCKET;
    if (!bucket) {
      throw new Error('AWS_TRANSCRIBE_INPUT_BUCKET not configured');
    }

    const key = `audio-uploads/${uuidv4()}/${req.file.originalname}`;

    // Upload to S3 using s3Service
    const s3Url = await s3Service.uploadFileMultipart(
      bucket,
      key,
      req.file.buffer,
      req.file.mimetype
    );

    // Attach S3 location to req.file for controller to use
    (req.file as any).location = s3Url;
    (req.file as any).key = key;

    console.log(`[UploadMiddleware] File uploaded to S3: ${key}`);
    next();
  } catch (error) {
    console.error('[UploadMiddleware] Error uploading to S3:', error);
    res.status(500).json({ error: 'Failed to upload file to S3' });
  }
};

