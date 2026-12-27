export const ORG_ROLES = ['ORG_ADMIN', 'FINANCE_MANAGER', 'FINANCE_EXECUTIVE', 'VIEWER'] as const;
export type OrgRole = (typeof ORG_ROLES)[number];

export const ROLE_LABELS: Record<OrgRole, string> = {
  ORG_ADMIN: 'Organization admin',
  FINANCE_MANAGER: 'Finance manager',
  FINANCE_EXECUTIVE: 'Finance executive',
  VIEWER: 'Viewer',
};

export interface OrganizationSummary {
  id: string;
  name: string;
  status: 'ACTIVE' | 'SUSPENDED';
  role: OrgRole;
}

export interface SessionInfo {
  user: { id: string; name: string; email: string; platformRole: 'USER' | 'SUPER_ADMIN' };
  organizations: OrganizationSummary[];
  /** Permissions only decide what to show. The backend enforces them. */
  activeOrganization: (OrganizationSummary & { permissions: string[] }) | null;
}

export interface AuthResponse {
  accessToken: string;
  session: SessionInfo;
}
