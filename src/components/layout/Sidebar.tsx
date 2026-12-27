import {
  BarChart3,
  Building2,
  CircleCheckBig,
  Copy,
  FileSpreadsheet,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  MessageCircleQuestion,
  ShoppingCart,
  Sparkles,
  Store,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useCan, useSession } from '../../features/auth/hooks';
import { updateSession } from '../../features/auth/session';
import { useSignOut } from '../../features/auth/useSignOut';
import { useToast } from '../../hooks/useToast';
import { toApiError } from '../../lib/api';
import { Button } from '../ui/Button';
import { SelectField } from '../ui/Field';
import { Avatar } from './Avatar';
import { Brand } from './Brand';

interface Item {
  to: string;
  label: string;
  icon: LucideIcon;
  permission?: string;
}

const MAIN: Item[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/invoices', label: 'Invoices', icon: FileText, permission: 'invoice:read' },
  { to: '/duplicates', label: 'Duplicates', icon: Copy, permission: 'invoice:read' },
  { to: '/purchase-orders', label: 'Purchase orders', icon: ShoppingCart, permission: 'purchase-order:read' },
  { to: '/vendors', label: 'Vendors', icon: Store, permission: 'purchase-order:read' },
  { to: '/approvals', label: 'Approvals', icon: CircleCheckBig, permission: 'invoice:approve' },
  { to: '/assistant', label: 'AI assistant', icon: MessageCircleQuestion, permission: 'ai:use' },
  { to: '/insights', label: 'AI insights', icon: Sparkles, permission: 'report:read' },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, permission: 'report:read' },
  { to: '/reports', label: 'Reports', icon: FileSpreadsheet, permission: 'report:read' },
  { to: '/audit', label: 'Audit trail', icon: History, permission: 'report:read' },
];
const SETTINGS: Item[] = [
  { to: '/settings/organization', label: 'Organization', icon: Building2, permission: 'organization:manage' },
  { to: '/settings/users', label: 'Users', icon: Users, permission: 'member:manage' },
  { to: '/settings/profile', label: 'Profile', icon: UserRound },
];

function NavList({ items, label }: { items: Item[]; label: string }) {
  const can = useCan();
  return (
    <nav aria-label={label}>
      <ul className="space-y-0.5">
        {items
          .filter(({ permission }) => !permission || can(permission))
          .map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex h-9 items-center gap-3 rounded-md px-3 text-sm transition-colors ${
                    isActive ? 'bg-accent-soft font-medium text-accent' : 'text-muted hover:bg-subtle hover:text-ink'
                  }`
                }
              >
                <Icon size={18} aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
      </ul>
    </nav>
  );
}

const NEW = 'new';

function OrganizationSwitcher() {
  const { organizations, activeOrganization } = useSession();
  const navigate = useNavigate();
  const toast = useToast();

  const change = async (id: string) => {
    if (id === NEW) return navigate('/organizations/new');
    try {
      await updateSession('post', '/organizations/switch', { organizationId: id });
      // The open record belongs to the previous organization.
      navigate('/');
    } catch (err) {
      toast(toApiError(err).message, 'error');
    }
  };

  return (
    <SelectField
      label="Active organization"
      hideLabel
      value={activeOrganization?.id ?? ''}
      onChange={(e) => void change(e.target.value)}
      options={[
        ...(activeOrganization ? [] : [{ value: '', label: 'No organization', disabled: true }]),
        ...organizations.map((o) => ({
          value: o.id,
          label: o.status === 'ACTIVE' ? o.name : `${o.name} (suspended)`,
          disabled: o.status !== 'ACTIVE',
        })),
        { value: NEW, label: '+ New organization' },
      ]}
    />
  );
}

export function Sidebar() {
  const { user } = useSession();
  const { signOut, pending } = useSignOut();
  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto p-4">
      <div className="px-1 pt-1">
        <Brand />
      </div>
      <OrganizationSwitcher />
      <NavList items={MAIN} label="Main" />
      <div>
        <p className="mb-1.5 px-3 text-xs font-medium text-muted">Settings</p>
        <NavList items={SETTINGS} label="Settings" />
      </div>
      <div className="mt-auto space-y-3 border-t border-line pt-4">
        <div className="flex items-center gap-3 px-1">
          <Avatar name={user.name} />
          <div className="min-w-0 text-sm">
            <p className="truncate font-medium text-ink">{user.name}</p>
            <p className="truncate text-muted">{user.email}</p>
          </div>
        </div>
        <Button variant="secondary" className="w-full" pending={pending} onClick={signOut}>
          <LogOut size={16} aria-hidden />
          Sign out
        </Button>
      </div>
    </div>
  );
}
