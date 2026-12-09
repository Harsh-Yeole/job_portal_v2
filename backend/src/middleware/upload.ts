import multer from 'multer';
import { BadRequestError } from '../utils/errors';

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const RESUME_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

const RESUME_EXTENSIONS = new Set(['.pdf', '.docx', '.txt']);

const storage = multer.memoryStorage();

export const uploadProfilePhoto = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter: (_req, file, cb) => {
    if (!IMAGE_MIME_TYPES.has(file.mimetype)) {
      cb(new BadRequestError('Only JPEG, PNG, WEBP, or GIF images are allowed'));
      return;
    }
    cb(null, true);
  },
});

export const uploadResume = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
  fileFilter: (_req, file, cb) => {
    const ext = file.originalname
      .slice(Math.max(0, file.originalname.lastIndexOf('.')))
      .toLowerCase();

    if (!RESUME_MIME_TYPES.has(file.mimetype) && !RESUME_EXTENSIONS.has(ext)) {
      cb(new BadRequestError('Only .pdf, .docx, and .txt resume files are allowed'));
      return;
    }
    cb(null, true);
  },
});
