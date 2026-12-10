import { useState, type FormEvent } from 'react';
import {
  Building2,
  Calendar,
  Edit3,
  GraduationCap,
  Loader2,
  Save,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ConnectionActionButtons } from '@/components/ConnectionActionButtons';
import { PostCard } from '@/components/PostCard';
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
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { getApiErrorMessage } from '@/lib/error';
import { formatDate } from '@/lib/format';
import { useAppSelector } from '@/store';
import {
  useGetPublicProfileQuery,
  useUpdateMeMutation,
} from '@/store/usersApi';

export function PublicProfilePage() {
  const { userId = '' } = useParams<{ userId: string }>();
  const currentUser = useAppSelector((state) => state.auth.user);

  const { data, isLoading, error } = useGetPublicProfileQuery(userId, {
    skip: !userId,
  });
  const [updateMe, { isLoading: isSaving }] = useUpdateMeMutation();

  const [isEditing, setIsEditing] = useState(false);
  const [bioInput, setBioInput] = useState('');
  const [collegeInput, setCollegeInput] = useState('');
  const [companyInput, setCompanyInput] = useState('');
  const [interestsInput, setInterestsInput] = useState('');

  const profile = data?.data;
  const profileUser = profile?.user;
  const isOwnProfile = Boolean(currentUser && profileUser && currentUser.id === profileUser.id);

  function startEditing() {
    if (!profileUser) return;
    setBioInput(profileUser.bio ?? '');
    setCollegeInput(profileUser.college ?? '');
    setCompanyInput(profileUser.company ?? '');
    setInterestsInput(profileUser.interests.join(', '));
    setIsEditing(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const interests = Array.from(
      new Set(
        interestsInput
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      )
    );

    try {
      await updateMe({
        bio: bioInput.trim() || null,
        college: collegeInput.trim() || null,
        company: companyInput.trim() || null,
        interests,
      }).unwrap();

      toast.success('Profile updated');
      setIsEditing(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update profile'));
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {isLoading && (
        <Card>
          <CardHeader className="space-y-3">
            <Skeleton className="h-16 w-16 rounded-full" />
            <Skeleton className="h-6 w-52" />
            <Skeleton className="h-4 w-72" />
          </CardHeader>
        </Card>
      )}

      {error && (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle>Unable to load profile</CardTitle>
            <CardDescription>
              {getApiErrorMessage(error, 'User profile not found')}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {profile && profileUser && (
        <>
          <Card>
            <CardHeader className="space-y-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  <UserAvatar
                    name={profileUser.name}
                    photoUrl={profileUser.photoUrl}
                    size="lg"
                  />
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-2xl">{profileUser.name}</CardTitle>
                      <Badge variant="secondary">{profileUser.role}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                      {profileUser.college && (
                        <span className="inline-flex items-center gap-1.5">
                          <GraduationCap className="size-4" />
                          {profileUser.college}
                        </span>
                      )}
                      {profileUser.company && (
                        <span className="inline-flex items-center gap-1.5">
                          <Building2 className="size-4" />
                          {profileUser.company}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-medium text-foreground">
                        <Users className="size-3.5 text-primary" />
                        {profile.connectionCount}{' '}
                        {profile.connectionCount === 1 ? 'connection' : 'connections'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3.5" />
                        Joined {formatDate(profileUser.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isOwnProfile ? (
                    <>
                      <Button size="sm" variant="outline" onClick={startEditing}>
                        <Edit3 className="size-4" />
                        <span>Edit Profile</span>
                      </Button>
                      <Button asChild size="sm" variant="ghost">
                        <Link to="/profile" title="Account & photo settings">
                          <Settings className="size-4" />
                        </Link>
                      </Button>
                    </>
                  ) : (
                    <ConnectionActionButtons
                      targetUserId={profileUser.id}
                      connectionStatus={profile.connectionStatus}
                      connectionId={profile.connectionId}
                    />
                  )}
                </div>
              </div>
            </CardHeader>

            <Separator />

            <CardContent className="space-y-4 pt-5">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  About
                </h2>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed">
                  {profileUser.bio || 'No bio added yet.'}
                </p>
              </div>

              {profileUser.interests.length > 0 && (
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Interests
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {profileUser.interests.map((interest) => (
                      <Badge key={interest} variant="outline">
                        {interest}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {isEditing && (
            <Card className="border-primary/40">
              <form onSubmit={handleSave}>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">Edit Public Profile</CardTitle>
                    <CardDescription>
                      Update your bio, college, company, and interests.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setIsEditing(false)}
                  >
                    <X className="size-4" />
                  </Button>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-bio">Bio</Label>
                    <Textarea
                      id="edit-bio"
                      rows={3}
                      placeholder="Tell people about your background, projects, or hiring focus..."
                      value={bioInput}
                      onChange={(e) => setBioInput(e.target.value)}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="edit-college">College / University</Label>
                      <Input
                        id="edit-college"
                        placeholder="IIIT Allahabad"
                        value={collegeInput}
                        onChange={(e) => setCollegeInput(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-company">Company</Label>
                      <Input
                        id="edit-company"
                        placeholder="Acme Corp"
                        value={companyInput}
                        onChange={(e) => setCompanyInput(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-interests">
                      Interests{' '}
                      <span className="text-xs font-normal text-muted-foreground">
                        (comma-separated)
                      </span>
                    </Label>
                    <Input
                      id="edit-interests"
                      placeholder="TypeScript, Distributed Systems, AI, React"
                      value={interestsInput}
                      onChange={(e) => setInterestsInput(e.target.value)}
                    />
                  </div>
                </CardContent>

                <CardFooter className="flex justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditing(false)}
                    disabled={isSaving}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Save className="size-4" />
                    )}
                    <span>{isSaving ? 'Saving...' : 'Save Profile'}</span>
                  </Button>
                </CardFooter>
              </form>
            </Card>
          )}

          <div className="space-y-4">
            <h2 className="text-lg font-semibold tracking-tight">
              Posts ({profile.posts.length})
            </h2>

            {profile.posts.length === 0 ? (
              <Card className="border-dashed">
                <CardHeader className="text-center">
                  <CardTitle className="text-base">No posts yet</CardTitle>
                  <CardDescription>
                    {isOwnProfile
                      ? 'Head to your Feed to share your first post.'
                      : `${profileUser.name} hasn't published any posts yet.`}
                  </CardDescription>
                </CardHeader>
                {isOwnProfile && (
                  <CardFooter className="justify-center">
                    <Button asChild variant="outline">
                      <Link to="/feed">Go to Feed</Link>
                    </Button>
                  </CardFooter>
                )}
              </Card>
            ) : (
              <div className="space-y-4">
                {profile.posts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
