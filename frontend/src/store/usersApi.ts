import { baseApi } from './api';
import type { ApiSuccessResponse, AuthResponseData } from '@/types/api';

export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    updateMe: builder.mutation<ApiSuccessResponse<AuthResponseData>, FormData>({
      query: (formData) => ({
        url: '/users/me',
        method: 'PATCH',
        body: formData,
      }),
      invalidatesTags: ['User'],
    }),
  }),
});

export const { useUpdateMeMutation } = usersApi;
