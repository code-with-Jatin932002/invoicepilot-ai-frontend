import { createApi, type BaseQueryFn } from '@reduxjs/toolkit/query/react';
import type { AxiosRequestConfig } from 'axios';
import { api, toApiError, type ApiError } from '../lib/api';

/** RTK Query on top of the Axios client, so token refresh works the same everywhere. */
const axiosBaseQuery: BaseQueryFn<AxiosRequestConfig | string, unknown, ApiError> = async (args, { signal }) => {
  try {
    const config = typeof args === 'string' ? { url: args } : args;
    return { data: (await api.request({ ...config, signal })).data ?? null };
  } catch (error) {
    return { error: toApiError(error) };
  }
};

/** Features add their endpoints with injectEndpoints. */
export const baseApi = createApi({
  baseQuery: axiosBaseQuery,
  tagTypes: ['Invoice', 'PurchaseOrder', 'Vendor', 'Approval', 'Insight', 'Notification', 'Member', 'Report', 'AiText', 'AiUsage', 'Audit', 'Duplicate'],
  // Other people change this data too, so a page never relies on an old copy.
  refetchOnMountOrArgChange: true,
  endpoints: () => ({}),
});

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export type ListQuery = Record<string, string | number>;
