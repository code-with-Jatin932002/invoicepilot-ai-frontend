import { baseApi, type ListQuery, type Page } from '../../app/baseApi';

export interface Notification {
  id: string;
  type: 'APPROVAL_REQUESTED' | 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED' | 'COMMENTED';
  title: string;
  body: string | null;
  invoiceId: string | null;
  readAt: string | null;
  createdAt: string;
}

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listNotifications: build.query<Page<Notification>, ListQuery>({
      query: (params) => ({ url: '/notifications', params }),
      providesTags: ['Notification'],
    }),
    getUnreadCount: build.query<{ count: number }, void>({
      query: () => '/notifications/unread-count',
      providesTags: ['Notification'],
    }),
    /** Marks one notification as read, or all of them when no id is given. */
    markRead: build.mutation<unknown, string | void>({
      query: (id) => ({ url: id ? `/notifications/${id}/read` : '/notifications/read-all', method: 'post' }),
      invalidatesTags: ['Notification'],
    }),
  }),
});

export const { useListNotificationsQuery, useGetUnreadCountQuery, useMarkReadMutation } = notificationsApi;
