import { baseApi } from './api';
import type {
  AcceptedConnection,
  ApiSuccessResponse,
  PendingRequestsResponseData,
} from '@/types/api';

export const connectionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    sendConnectionRequest: builder.mutation<
      ApiSuccessResponse<{ connection: unknown }>,
      { targetUserId: string }
    >({
      query: (body) => ({
        url: '/connections',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        'PeopleSearch',
        'UserProfile',
        'ConnectionRequests',
        'Connections',
      ],
    }),
    getPendingRequests: builder.query<
      ApiSuccessResponse<PendingRequestsResponseData>,
      void
    >({
      query: () => '/connections/requests',
      providesTags: ['ConnectionRequests'],
    }),
    respondToRequest: builder.mutation<
      ApiSuccessResponse<{ connection: unknown }>,
      { id: string; action: 'ACCEPT' | 'IGNORE' }
    >({
      query: ({ id, action }) => ({
        url: `/connections/${id}`,
        method: 'PATCH',
        body: { action },
      }),
      invalidatesTags: [
        'ConnectionRequests',
        'Connections',
        'PeopleSearch',
        'UserProfile',
        'Feed',
      ],
    }),
    deleteConnection: builder.mutation<
      { success: boolean; message: string },
      string
    >({
      query: (id) => ({
        url: `/connections/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [
        'Connections',
        'ConnectionRequests',
        'PeopleSearch',
        'UserProfile',
        'Feed',
      ],
    }),
    getConnections: builder.query<
      ApiSuccessResponse<{ connections: AcceptedConnection[] }>,
      void
    >({
      query: () => '/connections',
      providesTags: ['Connections'],
    }),
  }),
});

export const {
  useSendConnectionRequestMutation,
  useGetPendingRequestsQuery,
  useRespondToRequestMutation,
  useDeleteConnectionMutation,
  useGetConnectionsQuery,
} = connectionsApi;
