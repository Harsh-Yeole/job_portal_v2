import { useState, type FormEvent } from 'react';
import {
  Heart,
  Loader2,
  MessageSquare,
  Send,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { getApiErrorMessage } from '@/lib/error';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useAppSelector } from '@/store';
import {
  useCreatePostCommentMutation,
  useDeletePostMutation,
  useGetPostCommentsQuery,
  useTogglePostLikeMutation,
} from '@/store/postsApi';
import type { FeedPost } from '@/types/api';

interface PostCardProps {
  post: FeedPost;
}

export function PostCard({ post }: PostCardProps) {
  const currentUserId = useAppSelector((state) => state.auth.user?.id);
  const isAuthor = currentUserId === post.author.id;

  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');

  const [toggleLike, { isLoading: isLiking }] = useTogglePostLikeMutation();
  const [deletePost, { isLoading: isDeleting }] = useDeletePostMutation();
  const [createComment, { isLoading: isCommenting }] =
    useCreatePostCommentMutation();

  const { data: commentsData, isLoading: commentsLoading } =
    useGetPostCommentsQuery(post.id, {
      skip: !showComments,
    });

  const comments = commentsData?.data.comments ?? [];
  const headline = [post.author.company, post.author.college]
    .filter(Boolean)
    .join(' · ');

  async function handleLike() {
    try {
      await toggleLike(post.id).unwrap();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update like'));
    }
  }

  async function handleDelete() {
    try {
      await deletePost(post.id).unwrap();
      toast.success('Post deleted');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete post'));
    }
  }

  async function handleCommentSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;

    try {
      await createComment({ postId: post.id, content: trimmed }).unwrap();
      setCommentText('');
      if (!showComments) {
        setShowComments(true);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not post comment'));
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
        <div className="flex items-start gap-3">
          <Link to={`/profile/${post.author.id}`}>
            <UserAvatar
              name={post.author.name}
              photoUrl={post.author.photoUrl}
              size="md"
            />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/profile/${post.author.id}`}
                className="font-semibold hover:text-primary hover:underline"
              >
                {post.author.name}
              </Link>
              <Badge variant="secondary" className="text-[10px]">
                {post.author.role}
              </Badge>
            </div>
            {headline && (
              <p className="text-xs text-muted-foreground">{headline}</p>
            )}
            <p className="mt-0.5 text-xs text-muted-foreground">
              {formatDate(post.createdAt)}
            </p>
          </div>
        </div>

        {isAuthor && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDelete}
            disabled={isDeleting}
            title="Delete post"
            className="text-muted-foreground hover:text-destructive"
          >
            {isDeleting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Trash2 className="size-4" />
            )}
          </Button>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="whitespace-pre-line text-sm leading-relaxed">
          {post.content}
        </p>

        {post.mediaUrl && (
          <div className="overflow-hidden rounded-lg border bg-muted/20">
            <img
              src={post.mediaUrl}
              alt="Post attachment"
              className="max-h-96 w-full object-contain"
              loading="lazy"
            />
          </div>
        )}
      </CardContent>

      <Separator />

      <CardFooter className="flex flex-col items-stretch gap-3 pt-3">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLike}
            disabled={isLiking}
            className={cn(
              post.isLikedByMe && 'text-rose-600 hover:text-rose-600'
            )}
          >
            <Heart
              className={cn('size-4', post.isLikedByMe && 'fill-current')}
            />
            <span>
              {post.likeCount} {post.likeCount === 1 ? 'Like' : 'Likes'}
            </span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowComments((prev) => !prev)}
          >
            <MessageSquare className="size-4" />
            <span>
              {post.commentCount}{' '}
              {post.commentCount === 1 ? 'Comment' : 'Comments'}
            </span>
          </Button>
        </div>

        {showComments && (
          <div className="space-y-3 border-t pt-3">
            <form onSubmit={handleCommentSubmit} className="flex gap-2">
              <Input
                placeholder="Write a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                disabled={isCommenting}
              />
              <Button
                type="submit"
                size="sm"
                disabled={isCommenting || !commentText.trim()}
              >
                {isCommenting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
              </Button>
            </form>

            {commentsLoading && (
              <p className="text-xs text-muted-foreground">Loading comments...</p>
            )}

            {!commentsLoading && comments.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No comments yet. Be the first to comment!
              </p>
            )}

            {!commentsLoading && comments.length > 0 && (
              <div className="space-y-2.5">
                {comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="flex items-start gap-2.5 rounded-lg bg-muted/40 p-2.5"
                  >
                    <Link to={`/profile/${comment.author.id}`}>
                      <UserAvatar
                        name={comment.author.name}
                        photoUrl={comment.author.photoUrl}
                        size="sm"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/profile/${comment.author.id}`}
                          className="text-xs font-semibold hover:text-primary hover:underline"
                        >
                          {comment.author.name}
                        </Link>
                        <span className="text-[11px] text-muted-foreground">
                          {formatDate(comment.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-foreground">
                        {comment.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
