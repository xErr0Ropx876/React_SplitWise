import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, PlusCircle, ArrowLeftRight, UserCircle } from 'lucide-react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

export default function AppLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-cream dark:bg-[#1C1B19] text-ink dark:text-[#E5DED1]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-paper dark:bg-[#242320] border-t-2 border-ink dark:border-[#777166] grid grid-cols-5 h-16">
        {[
          { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
          { to: '/groups', label: 'Groups', icon: Users },
          { to: '/expenses/new', label: 'Add', icon: PlusCircle, highlight: true },
          { to: '/settlements', label: 'Settle', icon: ArrowLeftRight },
          { to: '/profile', label: 'Profile', icon: UserCircle },
        ].map(({ to, label, icon: Icon, highlight }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 font-mono text-[10px] font-bold uppercase ${
                highlight
                  ? 'bg-coral text-ink border-x-2 border-ink'
                  : isActive
                  ? 'bg-butter text-ink'
                  : 'text-ink/80 dark:text-[#E5DED1] hover:dark:bg-[#403C35]'
              }`
            }
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
