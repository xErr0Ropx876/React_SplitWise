import React from 'react';
import { Link } from 'react-router-dom';
import { Menu, Sun, Moon, Bell, Plus, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../context/NotificationContext';

export default function Navbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const { unreadCount } = useNotifications();

  return (
    <header className="h-16 bg-paper dark:bg-[#242320] border-b-2 border-ink dark:border-[#777166] px-4 lg:px-8 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-[4px] border-2 border-ink dark:border-[#777166] bg-paper dark:bg-[#34312C] text-ink dark:text-[#F5F0E6]"
          aria-label="Open menu"
        >
          <Menu className="w-4 h-4" />
        </button>
        <p className="hidden sm:block font-mono text-[11px] font-bold uppercase tracking-widest text-muted dark:text-[#B7AFA1]">
          Split Expenses • Simplify Settlements • Stay in Balance
        </p>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Link to="/expenses/new" className="nb-btn bg-coral text-ink px-3.5 py-2">
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add Expense</span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="p-2 rounded-[4px] border-[1.5px] border-ink dark:border-[#777166] bg-paper dark:bg-[#34312C] text-ink dark:text-[#FFE49A] hover:bg-butter hover:text-ink dark:hover:bg-[#403C35]"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <Link
          to="/notifications"
          className="relative p-2 rounded-[4px] border-[1.5px] border-ink dark:border-[#777166] bg-paper dark:bg-[#34312C] text-ink dark:text-[#F5F0E6] hover:bg-lavender hover:text-ink dark:hover:bg-[#403C35]"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 text-[10px] font-mono font-bold rounded-[3px] bg-coral border border-ink text-ink flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        <Link
          to="/profile"
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-[4px] border-[1.5px] border-ink dark:border-[#777166] bg-cream dark:bg-[#34312C] text-ink dark:text-[#F5F0E6] hover:bg-butter hover:text-ink dark:hover:bg-[#403C35]"
        >
          <div className="w-6 h-6 rounded-[3px] bg-lavender border border-ink text-ink flex items-center justify-center font-mono text-xs font-bold">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <span className="hidden md:block font-mono text-xs font-bold uppercase">
            {user?.name}
          </span>
        </Link>

        <button
          type="button"
          onClick={logout}
          title="Log out"
          className="p-2 rounded-[4px] border-[1.5px] border-ink dark:border-[#777166] bg-paper dark:bg-[#34312C] text-ink dark:text-[#F5F0E6] hover:bg-coral hover:text-ink dark:hover:bg-[#403C35]"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
