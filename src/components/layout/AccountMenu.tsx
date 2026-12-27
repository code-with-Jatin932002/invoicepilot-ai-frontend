import { ChevronDown, LogOut, UserRound } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSession } from '../../features/auth/hooks';
import { ROLE_LABELS } from '../../features/auth/types';
import { useSignOut } from '../../features/auth/useSignOut';
import { Button } from '../ui/Button';
import { Avatar } from './Avatar';

const ID = 'account-menu';

/** Who is signed in, and the way out. A native popover closes on Escape and on a click elsewhere. */
export function AccountMenu() {
  const { user, activeOrganization } = useSession();
  const { signOut, pending } = useSignOut();
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.hidePopover(), [pathname]);

  return (
    <>
      <Button variant="ghost" className="px-1.5" aria-label="Your account" popoverTarget={ID}>
        <Avatar name={user.name} />
        <ChevronDown size={16} aria-hidden className="hidden sm:block" />
      </Button>
      <div
        ref={ref}
        id={ID}
        popover="auto"
        className="fixed inset-auto top-15 right-3 w-72 max-w-[calc(100vw-1.5rem)] rounded-lg border border-line bg-surface text-sm text-ink shadow-lg sm:right-5"
      >
        <div className="flex items-center gap-3 border-b border-line p-4">
          <Avatar name={user.name} />
          <div className="min-w-0">
            <p className="truncate font-medium">{user.name}</p>
            <p className="truncate text-muted">{user.email}</p>
          </div>
        </div>
        {activeOrganization && (
          <div className="border-b border-line px-4 py-3">
            <p className="truncate">{activeOrganization.name}</p>
            <p className="text-muted">{ROLE_LABELS[activeOrganization.role]}</p>
          </div>
        )}
        <div className="p-1.5">
          <Link
            to="/settings/profile"
            className="flex h-9 items-center gap-2 rounded-md px-3.5 font-medium text-muted hover:bg-subtle hover:text-ink"
          >
            <UserRound size={16} aria-hidden />
            Profile and password
          </Link>
          <Button variant="danger" className="w-full justify-start" pending={pending} onClick={signOut}>
            <LogOut size={16} aria-hidden />
            Sign out
          </Button>
        </div>
      </div>
    </>
  );
}
