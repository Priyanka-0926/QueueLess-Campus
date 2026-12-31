import React, { useState } from 'react';
import {
  ArrowUpDown,
  Clock,
  Users,
  MapPin,
  Sparkles,
  CheckCircle,
  ExternalLink,
} from 'lucide-react';
import { useQueue } from '../../context/QueueContext';
import { CampusService } from '../../types/queue';

interface CompareServicesModalProps {
  onSelectService: (service: CampusService) => void;
}

export const CompareServicesModal: React.FC<CompareServicesModalProps> = ({
  onSelectService,
}) => {
  const { services, myTickets, joinQueue } = useQueue();
  const [sortBy, setSortBy] = useState<'waitTime' | 'queueLength' | 'distance'>('waitTime');

  const serviceList = Object.values(services);

  const sortedServices = [...serviceList].sort((a, b) => {
    if (sortBy === 'waitTime') return a.estimatedWait - b.estimatedWait;
    if (sortBy === 'queueLength') return a.queueLength - b.queueLength;
    if (sortBy === 'distance') return a.walkingMinutesFromQuad - b.walkingMinutesFromQuad;
    return 0;
  });

  const fastestService = [...serviceList].sort((a, b) => a.estimatedWait - b.estimatedWait)[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Compare Wait Times</h1>
          <p className="text-sm text-slate-500 mt-1">
            Compare live queues, wait estimates, and walking distance across campus.
          </p>
        </div>

        {fastestService && (
          <p className="text-sm text-slate-600 shrink-0">
            Shortest wait: <span className="font-semibold text-emerald-700">{fastestService.shortName}</span> ({fastestService.estimatedWait} min)
          </p>
        )}
      </div>

      {/* Sorting Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <ArrowUpDown className="w-3.5 h-3.5" />
          <span>Sort services by:</span>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
          <button
            onClick={() => setSortBy('waitTime')}
            className={`px-3 py-1 font-medium rounded-md transition-colors ${
              sortBy === 'waitTime' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600'
            }`}
          >
            Shortest Wait
          </button>
          <button
            onClick={() => setSortBy('queueLength')}
            className={`px-3 py-1 font-medium rounded-md transition-colors ${
              sortBy === 'queueLength' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600'
            }`}
          >
            Fewest People
          </button>
          <button
            onClick={() => setSortBy('distance')}
            className={`px-3 py-1 font-medium rounded-md transition-colors ${
              sortBy === 'distance' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600'
            }`}
          >
            Closest Distance
          </button>
        </div>
      </div>

      {/* Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sortedServices.map((service, index) => {
          const isFastest = service.id === fastestService.id;
          const hasTicket = myTickets.some(
            (t) => t.serviceId === service.id && (t.status === 'waiting' || t.status === 'almost_up' || t.status === 'called')
          );

          const statusColor =
            service.status === 'Low'
              ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
              : service.status === 'Moderate'
              ? 'text-blue-700 bg-blue-50 border-blue-200'
              : service.status === 'Busy'
              ? 'text-amber-700 bg-amber-50 border-amber-200'
              : 'text-rose-700 bg-rose-50 border-rose-200';

          return (
            <div
              key={service.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                isFastest
                  ? 'bg-gradient-to-b from-emerald-50/40 to-white border-emerald-300 ring-1 ring-emerald-500/20 shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-slate-400">
                    Rank #{index + 1}
                  </span>
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${statusColor}`}>
                    {service.status}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900">{service.name}</h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    <span>{service.location}</span>
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-center font-mono">
                  <div>
                    <span className="text-[10px] text-slate-400 font-sans block">Wait</span>
                    <span className="text-base font-bold text-indigo-700 tabular-nums">~{service.estimatedWait}m</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-sans block">Queue</span>
                    <span className="text-base font-bold text-slate-800 tabular-nums">{service.queueLength}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-sans block">Walk</span>
                    <span className="text-base font-bold text-slate-800 tabular-nums">{service.walkingMinutesFromQuad}m</span>
                  </div>
                </div>

                <div className="text-xs text-slate-600 space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Active Counters:</span>
                    <span className="font-semibold text-slate-700">{service.activeCounters} open</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Optimal Window:</span>
                    <span className="font-semibold text-indigo-600">{service.bestTimeWindow.start} - {service.bestTimeWindow.end}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => onSelectService(service)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1"
                >
                  <span>Details</span>
                  <ExternalLink className="w-3 h-3" />
                </button>

                {hasTicket ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>In Queue</span>
                  </span>
                ) : (
                  <button
                    onClick={() => joinQueue(service.id)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-transform active:scale-95"
                  >
                    Join Queue
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
