import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

const baseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl,
    credentials: 'include',
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.accessToken;
      if (token) headers.set('Authorization', `Bearer ${token}`);
      const csrf = document.cookie
        .split('; ')
        .find((row) => row.startsWith('edrs_csrf='))
        ?.split('=')[1];
      if (csrf) headers.set('x-edrs-csrf', decodeURIComponent(csrf));
      return headers;
    }
  }),
  tagTypes: ['User', 'Report', 'Notification', 'Registration', 'Hierarchy'],
  endpoints: (build) => ({
    login: build.mutation({
      query: (body) => ({ url: '/auth/login', method: 'POST', body })
    }),
    register: build.mutation({
      query: (body) => ({ url: '/auth/register', method: 'POST', body })
    }),
    me: build.query({
      query: () => '/auth/me',
      providesTags: ['User']
    }),
    dashboardSummary: build.query({
      query: () => '/dashboard/summary'
    }),
    reports: build.query({
      query: (params = {}) => ({ url: '/reports', params })
    }),
    createReport: build.mutation({
      query: (formData) => ({
        url: '/reports',
        method: 'POST',
        body: formData
      }),
      invalidatesTags: ['Report']
    }),
    report: build.query({
      query: (id) => `/reports/${id}`
    }),
    previewReport: build.query({
      query: (id) => `/reports/${id}/preview`
    }),
    categories: build.query({
      query: () => '/report-categories'
    }),
    registrations: build.query({
      query: () => '/registrations',
      providesTags: ['Registration']
    }),
    notifications: build.query({
      query: () => '/notifications',
      providesTags: ['Notification']
    }),
    designations: build.query({
      query: () => '/designations'
    }),
    departments: build.query({
      query: () => '/departments'
    }),
    hierarchy: build.query({
      query: () => '/hierarchy',
      providesTags: ['Hierarchy']
    })
  })
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useMeQuery,
  useDashboardSummaryQuery,
  useReportsQuery,
  useCreateReportMutation,
  useReportQuery,
  usePreviewReportQuery,
  useCategoriesQuery,
  useRegistrationsQuery,
  useNotificationsQuery,
  useDesignationsQuery,
  useDepartmentsQuery,
  useHierarchyQuery
} = api;
