import { Bell, Menu, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router-dom';
import { useSession } from '../../features/auth/hooks';
import { useGetUnreadCountQuery } from '../../features/notifications/api';
import { Button, ButtonLink } from '../ui/Button';
import { AccountMenu } from './AccountMenu';
import { Brand } from './Brand';
import { Sidebar } from './Sidebar';
import { ThemeButton } from './ThemeButton';

function NotificationLink() {
  const { data } = useGetUnreadCountQuery(undefined, {
    refetchOnMountOrArgChange: false,
    pollingInterval: 30_000,
    skipPollingIfUnfocused: true,
  });
  const count = data?.count ?? 0;
  return (
    <ButtonLink
      to="/notifications"
      variant="ghost"
      size="icon"
      className="relative"
      aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
    >
      <Bell size={18} aria-hidden />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute top-0.5 right-0 min-w-4 rounded-full bg-accent px-1 text-center text-[0.6875rem] leading-4 font-semibold text-on-accent"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </ButtonLink>
  );
}

/** The sidebar on small screens, in a native dialog so focus stays inside it. */
function MobileMenu() {
  const ref = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  useEffect(() => ref.current?.close(), [pathname]);

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        aria-label="Open menu"
        onClick={() => ref.current?.showModal()}
      >
        <Menu size={20} aria-hidden />
      </Button>
      <dialog
        ref={ref}
        aria-label="Menu"
        onClick={(e) => e.target === ref.current && ref.current.close()}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] border-r border-line bg-surface p-0 text-ink lg:hidden"
      >
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-3.5 right-3"
          aria-label="Close menu"
          onClick={() => ref.current?.close()}
        >
          <X size={18} aria-hidden />
        </Button>
        <Sidebar />
      </dialog>
    </>
  );
}

export function AppLayout() {
  const { activeOrganization } = useSession();
  const isNavigating = useNavigation().state === 'loading';

  return (
    <div className="lg:pl-64">
      <a
        href="#content"
        className="sr-only z-50 rounded-md bg-surface px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-surface lg:block">
        <Sidebar />
      </aside>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-surface px-4 sm:px-6">
        <MobileMenu />
        <div className="lg:hidden">
          <Brand isCompact />
        </div>
        <div className="ml-auto flex items-center gap-1">
          <ThemeButton />
          {activeOrganization && <NotificationLink key={activeOrganization.id} />}
          <AccountMenu />
        </div>
        {isNavigating && <div className="absolute inset-x-0 -bottom-px h-0.5 animate-pulse bg-accent" />}
      </header>
      <main id="content" tabIndex={-1} className="mx-auto max-w-7xl space-y-6 px-4 py-7 outline-none sm:px-6 lg:px-8">
        {/* The key discards everything held for the previous organization. */}
        <Outlet key={activeOrganization?.id} />
      </main>
      <ScrollRestoration />
    </div>
  );
}
