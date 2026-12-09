import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getApiErrorMessage } from '@/lib/error';
import { formatDate } from '@/lib/format';
import { useAppSelector } from '@/store';
import { useUpdateMeMutation } from '@/store/usersApi';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || (val.length >= 5 && val.length <= 30),
      'Phone must be between 5 and 30 characters'
    ),
});

export function ProfilePage() {
  const user = useAppSelector((state) => state.auth.user);
  const [updateMe, { isLoading }] = useUpdateMeMutation();

  const [nameInput, setNameInput] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});

  const name = nameInput ?? user?.name ?? '';
  const phone = phoneInput ?? user?.phone ?? '';

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (JPEG, PNG, WEBP, GIF)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5 MB');
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setPhotoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsed = profileSchema.safeParse({ name, phone });
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setErrors({
        name: fieldErrors.name?.[0],
        phone: fieldErrors.phone?.[0],
      });
      return;
    }

    setErrors({});

    const formData = new FormData();
    formData.append('name', parsed.data.name);
    formData.append('phone', parsed.data.phone);
    if (photoFile) {
      formData.append('photo', photoFile);
    }

    try {
      await updateMe(formData).unwrap();
      toast.success('Profile updated successfully');
      setPhotoFile(null);
      setNameInput(null);
      setPhoneInput(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update profile'));
    }
  }

  if (!user) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
        <p className="text-sm text-muted-foreground">
          Update your contact information and upload a profile photo to Cloudinary.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative w-fit">
              <UserAvatar
                name={user.name}
                photoUrl={previewUrl ?? user.photoUrl}
                size="lg"
              />
              <label
                htmlFor="photo-upload"
                className="absolute right-0 bottom-0 flex size-7 cursor-pointer items-center justify-center rounded-full border bg-background shadow-sm transition-colors hover:bg-muted"
                title="Change profile photo"
              >
                <Camera className="size-3.5" />
                <input
                  id="photo-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CardTitle>{user.name}</CardTitle>
                <Badge variant="secondary">{user.role}</Badge>
              </div>
              <CardDescription>{user.email}</CardDescription>
              <p className="text-xs text-muted-foreground">
                Member since {formatDate(user.createdAt)}
              </p>
            </div>
          </div>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="profile-email">Email</Label>
              <Input id="profile-email" value={user.email} disabled />
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-name">Full name</Label>
              <Input
                id="profile-name"
                value={name}
                onChange={(e) => setNameInput(e.target.value)}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-phone">Phone</Label>
              <Input
                id="profile-phone"
                value={phone}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="+1 555 234 5678"
                aria-invalid={Boolean(errors.phone)}
              />
              {errors.phone && (
                <p className="text-xs text-destructive">{errors.phone}</p>
              )}
            </div>

            {photoFile && (
              <p className="text-xs text-primary">
                Selected new photo: {photoFile.name}
              </p>
            )}
          </CardContent>

          <CardFooter className="pt-6">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              <span>{isLoading ? 'Saving changes...' : 'Save changes'}</span>
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
