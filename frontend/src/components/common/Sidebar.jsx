import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Receipt,
  ArrowLeftRight,
  BarChart3,
  Bell,
  UserCircle,
  Settings,
  X,
} from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/groups', label: 'My Groups', icon: Users },
  { to: '/expenses', label: 'All Expenses', icon: Receipt },
  { to: '/settlements', label: 'Settlements', icon: ArrowLeftRight },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/notifications', label: 'Notifications', icon: Bell, showBadge: true },
  { to: '/profile', label: 'Profile', icon: UserCircle },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const { unreadCount } = useNotifications();

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-ink/50 lg:hidden" onClick={onClose} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-paper dark:bg-[#242320] border-r-2 border-ink dark:border-[#777166] transform transition-transform duration-200 lg:translate-x-0 lg:static lg:inset-auto flex flex-col justify-between ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between h-16 px-5 border-b-2 border-ink dark:border-[#777166]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[4px] bg-coral border-2 border-ink shadow-nb-sm text-ink flex items-center justify-center font-mono font-bold">
                ₹
              </div>
              <span className="font-serif text-xl font-bold tracking-tight text-ink dark:text-[#F5F0E6]">
                SplitWise+
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-[4px] border border-ink dark:border-[#777166] text-ink dark:text-[#F5F0E6]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-4 space-y-1.5">
            {navItems.map(({ to, label, icon: Icon, showBadge }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 rounded-[4px] font-mono text-xs font-bold uppercase tracking-wider transition-all ${
                    isActive
                      ? 'bg-butter text-ink border-2 border-ink shadow-nb-sm dark:shadow-[2px_2px_0px_#0D0C0B]'
                      : 'text-ink/85 dark:text-[#F5F0E6] border-2 border-transparent hover:bg-cream dark:hover:bg-[#403C35]'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  {label}
                </span>
                {showBadge && unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-coral text-ink border border-ink rounded-[3px]">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t-2 border-ink dark:border-[#777166]">
          <div className="p-3 bg-mint dark:bg-[#25352B] border-2 border-ink dark:border-[#A9EBC2] rounded-[4px] shadow-nb-sm dark:shadow-[2px_2px_0px_#0D0C0B] text-ink dark:text-[#A9EBC2]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-ink dark:bg-[#A9EBC2] animate-nb-dot" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
                Ledger Synced • INR
              </span>
            </div>
            <p className="font-mono text-[10px] text-ink/75 dark:text-[#E5DED1] mt-1">
              Integer paise precision active
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
