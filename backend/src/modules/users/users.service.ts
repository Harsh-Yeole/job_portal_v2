import { eq } from 'drizzle-orm';
import { db } from '../../db';
import { users } from '../../db/schema';
import { uploadBufferToCloudinary } from '../../utils/cloudinary';
import { BadRequestError, NotFoundError } from '../../utils/errors';
import { sanitizeUser, type SafeUser } from '../auth/auth.service';
import type { UpdateProfileInput } from './users.schema';

export async function getMyProfile(userId: string): Promise<SafeUser> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return sanitizeUser(user);
}

export async function updateMyProfile(
  userId: string,
  input: UpdateProfileInput,
  photoFile?: Express.Multer.File
): Promise<SafeUser> {
  if (
    input.name === undefined &&
    input.phone === undefined &&
    !photoFile
  ) {
    throw new BadRequestError('Provide at least one field or photo to update');
  }

  let photoUrl: string | undefined;
  if (photoFile) {
    const uploaded = await uploadBufferToCloudinary(photoFile.buffer, {
      folder: 'job-portal/profile-photos',
      resourceType: 'image',
      publicId: `user-${userId}-${Date.now()}`,
    });
    photoUrl = uploaded.secure_url;
  }

  const updateFields: Partial<{
    name: string;
    phone: string | null;
    photoUrl: string;
  }> = {};

  if (input.name !== undefined) {
    updateFields.name = input.name;
  }
  if (input.phone !== undefined) {
    updateFields.phone = input.phone;
  }
  if (photoUrl !== undefined) {
    updateFields.photoUrl = photoUrl;
  }

  const [updated] = await db
    .update(users)
    .set(updateFields)
    .where(eq(users.id, userId))
    .returning();

  if (!updated) {
    throw new NotFoundError('User not found');
  }

  return sanitizeUser(updated);
}
