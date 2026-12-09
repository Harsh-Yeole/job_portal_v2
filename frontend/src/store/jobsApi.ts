import { baseApi } from './api';
import type {
  ApiSuccessResponse,
  CreateJobRequest,
  Job,
  RecommendedJob,
  SearchJobsParams,
} from '@/types/api';

export const jobsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    searchJobs: builder.query<
      ApiSuccessResponse<{ jobs: Job[] }>,
      SearchJobsParams | void
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.q?.trim()) searchParams.set('q', params.q.trim());
        if (params?.minSalary !== undefined && !Number.isNaN(params.minSalary)) {
          searchParams.set('minSalary', String(params.minSalary));
        }
        if (params?.location?.trim()) {
          searchParams.set('location', params.location.trim());
        }
        if (params?.limit !== undefined) {
          searchParams.set('limit', String(params.limit));
        }
        if (params?.offset !== undefined) {
          searchParams.set('offset', String(params.offset));
        }
        const qs = searchParams.toString();
        return qs ? `/jobs?${qs}` : '/jobs';
      },
      providesTags: ['Job'],
    }),
    getJobById: builder.query<ApiSuccessResponse<{ job: Job }>, string>({
      query: (id) => `/jobs/${id}`,
      providesTags: (_res, _err, id) => [{ type: 'Job', id }],
    }),
    getMyJobs: builder.query<ApiSuccessResponse<{ jobs: Job[] }>, void>({
      query: () => '/jobs/me',
      providesTags: ['Job'],
    }),
    createJob: builder.mutation<
      ApiSuccessResponse<{ job: Job }>,
      CreateJobRequest
    >({
      query: (body) => ({
        url: '/jobs',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Job'],
    }),
    recommendJobs: builder.mutation<
      ApiSuccessResponse<{ jobs: RecommendedJob[] }>,
      { formData: FormData; limit?: number }
    >({
      query: ({ formData, limit = 10 }) => ({
        url: `/jobs/recommended?limit=${limit}`,
        method: 'POST',
        body: formData,
      }),
    }),
  }),
});

export const {
  useSearchJobsQuery,
  useGetJobByIdQuery,
  useGetMyJobsQuery,
  useCreateJobMutation,
  useRecommendJobsMutation,
} = jobsApi;
