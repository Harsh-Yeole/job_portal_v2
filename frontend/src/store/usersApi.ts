import { baseApi } from './api';
import type {
  ApiSuccessResponse,
  AuthResponseData,
  PublicProfileData,
  SearchUsersResponseData,
  UpdateProfileJsonPayload,
} from '@/types/api';

export interface SearchUsersParams {
  q?: string;
  page?: number;
  limit?: number;
}

export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    updateMe: builder.mutation<
      ApiSuccessResponse<AuthResponseData>,
      FormData | UpdateProfileJsonPayload
    >({
      query: (payload) => ({
        url: '/users/me',
        method: 'PATCH',
        body: payload,
      }),
      invalidatesTags: ['User', 'UserProfile', 'PeopleSearch', 'Feed'],
    }),
    searchUsers: builder.query<
      ApiSuccessResponse<SearchUsersResponseData>,
      SearchUsersParams | void
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.q?.trim()) searchParams.set('q', params.q.trim());
        if (params?.page !== undefined) searchParams.set('page', String(params.page));
        if (params?.limit !== undefined) searchParams.set('limit', String(params.limit));
        const qs = searchParams.toString();
        return qs ? `/users/search?${qs}` : '/users/search';
      },
      providesTags: ['PeopleSearch'],
    }),
    getPublicProfile: builder.query<
      ApiSuccessResponse<PublicProfileData>,
      string
    >({
      query: (userId) => `/users/${userId}`,
      providesTags: (_res, _err, userId) => [{ type: 'UserProfile', id: userId }],
    }),
  }),
});

export const {
  useUpdateMeMutation,
  useSearchUsersQuery,
  useGetPublicProfileQuery,
} = usersApi;
