import { baseApi } from './api';
import type {
  ApiSuccessResponse,
  FeedPost,
  PostComment,
} from '@/types/api';

export interface FeedQueryParams {
  page?: number;
  limit?: number;
}

export interface FeedResponseData {
  posts: FeedPost[];
  page: number;
  limit: number;
}

export const postsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createPost: builder.mutation<
      ApiSuccessResponse<{ post: FeedPost }>,
      FormData
    >({
      query: (formData) => ({
        url: '/posts',
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: ['Feed', 'UserProfile'],
    }),
    getFeed: builder.query<
      ApiSuccessResponse<FeedResponseData>,
      FeedQueryParams | void
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.page !== undefined) searchParams.set('page', String(params.page));
        if (params?.limit !== undefined) searchParams.set('limit', String(params.limit));
        const qs = searchParams.toString();
        return qs ? `/posts/feed?${qs}` : '/posts/feed';
      },
      providesTags: ['Feed'],
    }),
    deletePost: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/posts/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Feed', 'UserProfile'],
    }),
    togglePostLike: builder.mutation<
      ApiSuccessResponse<{ liked: boolean; likeCount: number }>,
      string
    >({
      query: (id) => ({
        url: `/posts/${id}/like`,
        method: 'POST',
      }),
      invalidatesTags: ['Feed', 'UserProfile'],
    }),
    getPostComments: builder.query<
      ApiSuccessResponse<{ comments: PostComment[] }>,
      string
    >({
      query: (postId) => `/posts/${postId}/comments`,
      providesTags: (_res, _err, postId) => [{ type: 'PostComments', id: postId }],
    }),
    createPostComment: builder.mutation<
      ApiSuccessResponse<{ comment: PostComment }>,
      { postId: string; content: string }
    >({
      query: ({ postId, content }) => ({
        url: `/posts/${postId}/comments`,
        method: 'POST',
        body: { content },
      }),
      invalidatesTags: (_res, _err, { postId }) => [
        { type: 'PostComments', id: postId },
        'Feed',
        'UserProfile',
      ],
    }),
  }),
});

export const {
  useCreatePostMutation,
  useGetFeedQuery,
  useDeletePostMutation,
  useTogglePostLikeMutation,
  useGetPostCommentsQuery,
  useCreatePostCommentMutation,
} = postsApi;
