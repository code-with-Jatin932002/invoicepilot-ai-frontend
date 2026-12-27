import { baseApi } from '../../app/baseApi';
import type { OrgRole } from '../auth/types';

export interface Member {
  id: string;
  role: OrgRole;
  createdAt: string;
  user: { id: string; name: string; email: string };
}

export interface Invitation {
  id: string;
  email: string;
  role: OrgRole;
  expiresAt: string;
}

const MEMBERS = '/organizations/current/members';
const INVITATIONS = '/organizations/current/invitations';

export const settingsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listMembers: build.query<{ members: Member[] }, void>({ query: () => MEMBERS, providesTags: ['Member'] }),
    changeRole: build.mutation<Member, { id: string; role: string }>({
      query: ({ id, role }) => ({ url: `${MEMBERS}/${id}`, method: 'patch', data: { role } }),
      invalidatesTags: ['Member'],
    }),
    removeMember: build.mutation<unknown, string>({
      query: (id) => ({ url: `${MEMBERS}/${id}`, method: 'delete' }),
      invalidatesTags: ['Member'],
    }),
    listInvitations: build.query<{ invitations: Invitation[] }, void>({
      query: () => INVITATIONS,
      providesTags: ['Member'],
    }),
    invite: build.mutation<Invitation, Record<string, string>>({
      query: (data) => ({ url: INVITATIONS, method: 'post', data }),
      invalidatesTags: ['Member'],
    }),
    cancelInvitation: build.mutation<unknown, string>({
      query: (id) => ({ url: `${INVITATIONS}/${id}`, method: 'delete' }),
      invalidatesTags: ['Member'],
    }),
  }),
});

export const {
  useListMembersQuery,
  useChangeRoleMutation,
  useRemoveMemberMutation,
  useListInvitationsQuery,
  useInviteMutation,
  useCancelInvitationMutation,
} = settingsApi;
