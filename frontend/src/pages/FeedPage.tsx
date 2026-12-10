import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Loader2, Send, Users, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { PostCard } from '@/components/PostCard';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { getApiErrorMessage } from '@/lib/error';
import { useAppSelector } from '@/store';
import { useCreatePostMutation, useGetFeedQuery } from '@/store/postsApi';

const FEED_PAGE_SIZE = 20;

export function FeedPage() {
  const user = useAppSelector((state) => state.auth.user);
  const [page, setPage] = useState(1);

  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const { data, isLoading, isFetching, error } = useGetFeedQuery({
    page,
    limit: FEED_PAGE_SIZE,
  });
  const [createPost, { isLoading: isPosting }] = useCreatePostMutation();

  const posts = data?.data.posts ?? [];

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleImageSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Only JPEG, PNG, WEBP, or GIF images are allowed');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5 MB');
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function clearImage() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setImageFile(null);
    setPreviewUrl(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      toast.error('Write something before posting');
      return;
    }

    const formData = new FormData();
    formData.append('content', trimmed);
    if (imageFile) {
      formData.append('image', imageFile);
    }

    try {
      await createPost(formData).unwrap();
      toast.success('Post published!');
      setContent('');
      clearImage();
      setPage(1);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to publish post'));
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Friends Feed</h1>
        <p className="text-sm text-muted-foreground">
          Share updates and see posts from your accepted connections.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit}>
          <CardHeader className="flex flex-row items-center gap-3 pb-3">
            {user && (
              <UserAvatar
                name={user.name}
                photoUrl={user.photoUrl}
                size="md"
              />
            )}
            <div>
              <CardTitle className="text-base">Create a post</CardTitle>
              <CardDescription>
                Share an achievement, project, or job update with your network.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-3">
            <Textarea
              rows={3}
              placeholder="What do you want to share with your network?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={isPosting}
            />

            {previewUrl && (
              <div className="relative overflow-hidden rounded-lg border bg-muted/20">
                <img
                  src={previewUrl}
                  alt="Upload preview"
                  className="max-h-72 w-full object-contain"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  onClick={clearImage}
                  className="absolute top-2 right-2 size-7 rounded-full shadow"
                  title="Remove image"
                >
                  <X className="size-4" />
                </Button>
              </div>
            )}
          </CardContent>

          <CardFooter className="flex items-center justify-between pt-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted">
              <ImagePlus className="size-4 text-primary" />
              <span>{imageFile ? 'Change photo' : 'Add photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageSelect}
                disabled={isPosting}
                className="hidden"
              />
            </label>

            <Button type="submit" disabled={isPosting || !content.trim()}>
              {isPosting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              <span>{isPosting ? 'Posting...' : 'Post'}</span>
            </Button>
          </CardFooter>
        </form>
      </Card>

      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Card key={idx}>
              <CardHeader className="space-y-2">
                <Skeleton className="h-5 w-44" />
                <Skeleton className="h-4 w-28" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {error && (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle className="text-base">Failed to load feed</CardTitle>
            <CardDescription>
              {getApiErrorMessage(error, 'Could not fetch posts')}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {!isLoading && !error && posts.length === 0 && (
        <Card className="border-dashed">
          <CardHeader className="text-center">
            <CardTitle className="text-base">Your feed is quiet</CardTitle>
            <CardDescription>
              Connect with students and recruiters to see their posts here, or write
              your own first post above.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button asChild variant="outline">
              <Link to="/network">
                <Users className="size-4" />
                <span>Find People on Network</span>
              </Link>
            </Button>
          </CardFooter>
        </Card>
      )}

      {!isLoading && !error && posts.length > 0 && (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}

          <div className="flex items-center justify-between pt-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="text-xs text-muted-foreground">Page {page}</span>
            <Button
              variant="outline"
              size="sm"
              disabled={posts.length < FEED_PAGE_SIZE || isFetching}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
