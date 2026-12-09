import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import { env } from '../config/env';
import { BadRequestError } from './errors';

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

export interface UploadBufferOptions {
  folder: string;
  resourceType?: 'image' | 'raw' | 'auto';
  publicId?: string;
}

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  options: UploadBufferOptions
): Promise<UploadApiResponse> {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new BadRequestError('Cloudinary is not configured in environment variables');
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder,
        resource_type: options.resourceType ?? 'auto',
        public_id: options.publicId,
      },
      (error, result) => {
        if (error || !result) {
          const msg =
            error && typeof error === 'object' && 'message' in error
              ? String((error as { message?: unknown }).message)
              : 'Cloudinary upload failed without result';
          reject(error instanceof Error ? error : new Error(msg));
          return;
        }
        resolve(result);
      }
    );

    stream.end(buffer);
  });
}
