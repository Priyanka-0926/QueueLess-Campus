import React from 'react';
import {
  LayoutGrid,
  UtensilsCrossed,
  MapPin,
  BarChart3,
  Ticket,
  Activity,
  Sliders,
  Lightbulb,
} from 'lucide-react';
import { useQueue } from '../../context/QueueContext';

interface MobileBottomNavProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentTab,
  onSelectTab,
}) => {
  const { currentRole, activeTicket } = useQueue();

  const studentItems: { id: string; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; hasDot?: boolean }[] = [
    { id: 'services', label: 'Services', icon: LayoutGrid },
    { id: 'canteen-solver', label: 'Canteen', icon: UtensilsCrossed },
    { id: 'map', label: 'Map', icon: MapPin },
    { id: 'compare', label: 'Compare', icon: BarChart3 },
    { id: 'tickets', label: 'My Ticket', icon: Ticket, hasDot: Boolean(activeTicket) },
  ];

  const adminItems: { id: string; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; hasDot?: boolean }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'bottlenecks', label: 'Analytics', icon: Activity },
    { id: 'whatif', label: 'Capacity', icon: Sliders },
    { id: 'insights', label: 'Insights', icon: Lightbulb },
  ];

  const items = currentRole === 'student' ? studentItems : adminItems;

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 safe-area-bottom"
      aria-label="Mobile navigation"
    >
      <div
        className={`grid ${items.length === 5 ? 'grid-cols-5' : 'grid-cols-4'} h-16 max-w-lg mx-auto px-1`}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          const isTicketUrgent =
            item.id === 'tickets' &&
            activeTicket &&
            (activeTicket.status === 'called' || activeTicket.currentPosition <= 3);

          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 transition-colors focus:outline-none ${
                isActive ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="relative">
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.25 : 1.75} />
                {item.hasDot && (
                  <span
                    className={`absolute -top-0.5 -right-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                      isTicketUrgent ? 'bg-emerald-500 animate-pulse' : 'bg-indigo-600'
                    }`}
                  />
                )}
              </span>
              <span className={`text-[10px] leading-none ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
