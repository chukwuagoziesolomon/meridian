'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutGrid,
  ArrowDownToLine,
  ArrowUpFromLine,
  Sprout,
  Receipt,
  Users,
  Settings,
  LogOut,
  Bell,
  Search,
  Shield,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';

const navGroups = [
  {
    label: 'Portfolio',
    items: [{ href: '/dashboard', label: 'Overview', icon: LayoutGrid }],
  },
  {
    label: 'Funds',
    items: [
      { href: '/deposits', label: 'Deposits', icon: ArrowDownToLine },
      { href: '/withdrawals', label: 'Withdrawals', icon: ArrowUpFromLine },
      { href: '/transactions', label: 'Transactions', icon: Receipt },
    ],
  },
  {
    label: 'Grow',
    items: [
      { href: '/plans', label: 'Investment plans', icon: Sprout },
      { href: '/referrals', label: 'Referrals', icon: Users },
    ],
  },
];

export default function DashboardShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  function handleLogout() {
    logout().then(() => {
      router.push('/login');
    });
  }

  return (
    <div className="min-h-screen bg-ink text-parchment">
      <div className="mx-auto flex max-w-7xl">
        {/* Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-brass/10 px-5 py-7 md:flex">
          <Link href="/" className="mb-10 flex items-center gap-2 px-2">
            <span className="font-display text-lg text-parchment">
              Meridian
            </span>
            <span className="h-1 w-1 rounded-full bg-brass" />
          </Link>

          <nav className="flex flex-1 flex-col gap-5 overflow-y-auto">
            {navGroups.map((group) => (
              <div key={group.label}>
                <p className="mb-1.5 px-3 font-mono text-[10px] uppercase tracking-[0.2em] text-mist/60">
                  {group.label}
                </p>
                <div className="flex flex-col gap-1">
                  {group.items.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                          active
                            ? 'bg-emerald-deep/50 text-parchment'
                            : 'text-mist hover:bg-ink-2 hover:text-parchment'
                        }`}
                      >
                        <item.icon size={17} />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
            {(user?.role === 'admin' || pathname.startsWith('/admin')) && (
              <div>
                <p className="mb-1.5 px-3 font-mono text-[10px] uppercase tracking-[0.2em] text-mist/60">
                  Administration
                </p>
                <div className="flex flex-col gap-1">
                  <Link
                    href="/admin"
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                      pathname === '/admin'
                        ? 'bg-emerald-deep/50 text-parchment'
                        : 'text-mist hover:bg-ink-2 hover:text-parchment'
                    }`}
                  >
                    <Shield size={17} />
                    Admin console
                  </Link>
                  <Link
                    href="/admin/withdrawals"
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                      pathname === '/admin/withdrawals'
                        ? 'bg-emerald-deep/50 text-parchment'
                        : 'text-mist hover:bg-ink-2 hover:text-parchment'
                    }`}
                  >
                    <ArrowUpFromLine size={17} />
                    Withdrawal queue
                  </Link>
                </div>
              </div>
            )}
          </nav>

          <div className="flex flex-col gap-1 border-t border-brass/10 pt-3">
            <Link
              href="/settings"
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                pathname === '/settings'
                  ? 'bg-emerald-deep/50 text-parchment'
                  : 'text-mist hover:bg-ink-2 hover:text-parchment'
              }`}
            >
              <Settings size={17} />
              Settings
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-mist transition-colors hover:bg-ink-2 hover:text-parchment"
            >
              <LogOut size={17} />
              Sign out
            </button>
          </div>
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-brass/10 bg-ink/85 px-6 py-5 backdrop-blur-md md:px-10">
            <div>
              <motion.h1
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="font-display text-2xl text-parchment"
              >
                {title}
              </motion.h1>
              {subtitle && (
                <p className="mt-0.5 text-sm text-mist">{subtitle}</p>
              )}
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden items-center gap-2 rounded-full border border-brass/15 bg-ink-2 px-3.5 py-2 sm:flex">
                <Search size={14} className="text-mist" />
                <input
                  placeholder="Search"
                  className="w-32 bg-transparent text-sm text-parchment outline-none placeholder:text-mist/50"
                />
              </div>
              <button
                aria-label="Notifications"
                className="relative rounded-full border border-brass/15 bg-ink-2 p-2.5 text-mist hover:text-parchment"
              >
                <Bell size={16} />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-brass" />
              </button>
              {user?.image ? (
                <img
                  src={user.image}
                  alt={user.name ?? 'User'}
                  className="h-9 w-9 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-light to-brass font-mono text-xs font-medium text-ink">
                  {user?.name?.[0]?.toUpperCase() ?? 'M'}
                </div>
              )}
            </div>
          </header>

          <main className="px-6 py-8 md:px-10">{children}</main>
        </div>
      </div>
    </div>
  );
}
