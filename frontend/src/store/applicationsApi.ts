import { baseApi } from './api';
import type {
  ApiSuccessResponse,
  Application,
  JobApplicant,
  StudentApplication,
  UpdateApplicationStatusRequest,
} from '@/types/api';

export const applicationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    applyToJob: builder.mutation<
      ApiSuccessResponse<{ application: Application }>,
      { jobId: string; formData: FormData }
    >({
      query: ({ jobId, formData }) => ({
        url: `/jobs/${jobId}/apply`,
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: ['Application'],
    }),
    getMyApplications: builder.query<
      ApiSuccessResponse<{ applications: StudentApplication[] }>,
      void
    >({
      query: () => '/applications/me',
      providesTags: ['Application'],
    }),
    getJobApplications: builder.query<
      ApiSuccessResponse<{ applications: JobApplicant[] }>,
      string
    >({
      query: (jobId) => `/jobs/${jobId}/applications`,
      providesTags: (_res, _err, jobId) => [{ type: 'Application', id: jobId }],
    }),
    updateApplicationStatus: builder.mutation<
      ApiSuccessResponse<{ application: Application }>,
      UpdateApplicationStatusRequest
    >({
      query: ({ id, status }) => ({
        url: `/applications/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['Application'],
    }),
  }),
});

export const {
  useApplyToJobMutation,
  useGetMyApplicationsQuery,
  useGetJobApplicationsQuery,
  useUpdateApplicationStatusMutation,
} = applicationsApi;
