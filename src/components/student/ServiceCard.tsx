import React from 'react';
import {
  UtensilsCrossed,
  Building2,
  Monitor,
  BookOpen,
  Headphones,
  Printer,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { CampusService, CongestionStatus } from '../../types/queue';

interface ServiceCardProps {
  service: CampusService;
  isEnqueued: boolean;
  onSelect: (service: CampusService) => void;
  onJoinDirect: (service: CampusService) => void;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({
  service,
  isEnqueued,
  onSelect,
  onJoinDirect,
}) => {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'UtensilsCrossed':
        return <UtensilsCrossed className="w-5 h-5" />;
      case 'Building2':
        return <Building2 className="w-5 h-5" />;
      case 'Monitor':
        return <Monitor className="w-5 h-5" />;
      case 'BookOpen':
        return <BookOpen className="w-5 h-5" />;
      case 'Headphones':
        return <Headphones className="w-5 h-5" />;
      case 'Printer':
        return <Printer className="w-5 h-5" />;
      default:
        return <Building2 className="w-5 h-5" />;
    }
  };

  const getStatusStyle = (status: CongestionStatus) => {
    switch (status) {
      case 'Low':
        return { text: 'text-emerald-700', dot: 'bg-emerald-500' };
      case 'Moderate':
        return { text: 'text-blue-700', dot: 'bg-blue-500' };
      case 'Busy':
        return { text: 'text-amber-700', dot: 'bg-amber-500' };
      case 'Very Busy':
        return { text: 'text-rose-700', dot: 'bg-rose-500' };
    }
  };

  const statusStyle = getStatusStyle(service.status);
  const desks = service.desks || [];
  const openCount = desks.length > 0 ? desks.filter((d) => d.status === 'active').length : service.activeCounters;
  const pausedCount = desks.filter((d) => d.status === 'paused').length;

  return (
    <div
      onClick={() => onSelect(service)}
      className="group bg-white rounded-xl border border-slate-200 hover:border-slate-300 transition-colors cursor-pointer flex flex-col justify-between p-5"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
              {getIcon(service.iconName)}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-slate-900 truncate group-hover:text-indigo-600 transition-colors">
                {service.shortName}
              </h3>
              <p className="text-xs text-slate-500 truncate">{service.location}</p>
            </div>
          </div>

          <span className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 ${statusStyle.text}`}>
            <span className={`w-2 h-2 rounded-full ${statusStyle.dot}`} />
            {service.status}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 py-3 border-y border-slate-100">
          <div>
            <span className="text-xs text-slate-500 block">In queue</span>
            <span className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
              {service.queueLength}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-500 block">Estimated wait</span>
            <span className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
              {service.estimatedWait} <span className="text-xs font-sans font-normal text-slate-500">min</span>
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
          <span className="truncate">
            {openCount} of {service.maxCounters} open
            {pausedCount > 0 && (
              <span className="text-amber-700 font-medium"> · {pausedCount} paused</span>
            )}
          </span>
          <span className="text-slate-500 shrink-0">Best: {service.bestTimeWindow.start}</span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelect(service);
          }}
          className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 transition-colors"
        >
          <span>Details</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        {isEnqueued ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            In queue
          </span>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onJoinDirect(service);
            }}
            className="px-3.5 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
          >
            Join Queue
          </button>
        )}
      </div>
    </div>
  );
};
