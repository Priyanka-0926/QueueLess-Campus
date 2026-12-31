import React from 'react';
import { Bell, ShieldCheck } from 'lucide-react';
import { useQueue } from '../../context/QueueContext';

interface HeaderProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenNotifications: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  onOpenNotifications,
}) => {
  const {
    currentRole,
    setRole,
    studentProfile,
    adminProfile,
    unreadNotificationCount,
    activeTicket,
  } = useQueue();

  const studentNavItems = [
    { id: 'services', label: 'Services' },
    { id: 'canteen-solver', label: 'Canteen Lanes' },
    { id: 'map', label: 'Campus Map' },
    { id: 'compare', label: 'Compare Waits' },
    { id: 'tickets', label: activeTicket ? 'My Ticket' : 'My Tickets' },
  ];

  const adminNavItems = [
    { id: 'overview', label: 'Overview' },
    { id: 'bottlenecks', label: 'Analytics' },
    { id: 'whatif', label: 'Capacity Plan' },
    { id: 'insights', label: 'Insights' },
  ];

  const navItems = currentRole === 'student' ? studentNavItems : adminNavItems;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Brand wordmark */}
          <button
            onClick={() => onSelectTab(currentRole === 'student' ? 'services' : 'overview')}
            className="text-lg font-bold tracking-tight text-slate-900 hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md"
          >
            QueueLess Campus
          </button>

          {/* Navigation links */}
          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    isActive
                      ? 'text-slate-900 border-indigo-600 font-semibold'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Actions & account */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onOpenNotifications}
              className="relative p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationCount > 0 && (
                <span className="absolute top-1 right-1 flex h-2 w-2 rounded-full bg-rose-600" />
              )}
            </button>

            <div className="flex items-center p-0.5 bg-slate-100 rounded-lg">
              <button
                onClick={() => {
                  setRole('student');
                  onSelectTab('services');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  currentRole === 'student'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Student
              </button>
              <button
                onClick={() => {
                  setRole('admin');
                  onSelectTab('overview');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  currentRole === 'admin'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Admin
              </button>
            </div>

            <div className="hidden lg:flex items-center gap-2 pl-3 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center text-xs font-semibold">
                {currentRole === 'student' ? (
                  studentProfile.avatar
                ) : (
                  <ShieldCheck className="w-4 h-4 text-slate-700" />
                )}
              </div>
              <span className="text-sm font-medium text-slate-800 whitespace-nowrap">
                {currentRole === 'student' ? studentProfile.name : adminProfile.name}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
