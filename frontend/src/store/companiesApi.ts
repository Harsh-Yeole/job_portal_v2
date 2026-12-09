import { baseApi } from './api';
import type {
  ApiSuccessResponse,
  Company,
  CreateCompanyRequest,
} from '@/types/api';

export const companiesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createCompany: builder.mutation<
      ApiSuccessResponse<{ company: Company }>,
      CreateCompanyRequest
    >({
      query: (body) => ({
        url: '/companies',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Company'],
    }),
    getMyCompanies: builder.query<
      ApiSuccessResponse<{ companies: Company[] }>,
      void
    >({
      query: () => '/companies/me',
      providesTags: ['Company'],
    }),
    getCompanyById: builder.query<
      ApiSuccessResponse<{ company: Company }>,
      string
    >({
      query: (id) => `/companies/${id}`,
      providesTags: (_res, _err, id) => [{ type: 'Company', id }],
    }),
  }),
});

export const {
  useCreateCompanyMutation,
  useGetMyCompaniesQuery,
  useGetCompanyByIdQuery,
} = companiesApi;
