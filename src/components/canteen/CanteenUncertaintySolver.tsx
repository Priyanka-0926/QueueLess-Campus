import React from 'react';
import { Clock, MapPin, TrendingDown, PauseCircle, CheckCircle2 } from 'lucide-react';
import { useQueue } from '../../context/QueueContext';

export const CanteenUncertaintySolver: React.FC = () => {
  const {
    services,
    canteenLanes,
    selectedCanteenLane,
    setSelectedCanteenLane,
    joinQueue,
    myTickets,
  } = useQueue();
  const canteen = services['canteen'];
  const pausedDesks = (canteen.desks || []).filter((d) => d.status === 'paused');

  const activeCanteenTicket = myTickets.find(
    (t) =>
      t.serviceId === 'canteen' &&
      (t.status === 'waiting' || t.status === 'almost_up' || t.status === 'called')
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Low':
        return 'text-emerald-700';
      case 'Moderate':
        return 'text-blue-700';
      case 'Busy':
        return 'text-amber-700';
      default:
        return 'text-rose-700';
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Campus Dining Canteen
          </h1>
          <p className="text-sm text-slate-500 mt-1 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
            <span>{canteen.location}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <span className="text-xs text-slate-500 block">Total Waiting</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {canteen.queueLength} people
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-500 block">Best Visit Window</span>
            <span className="font-medium text-emerald-700">
              {canteen.bestTimeWindow.start} – {canteen.bestTimeWindow.end}
            </span>
          </div>
        </div>
      </div>

      {pausedDesks.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <PauseCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">
              {pausedDesks.length} dining {pausedDesks.length === 1 ? 'counter is' : 'counters are'} currently paused
            </span>
            <span className="text-amber-800">
              {' '}
              ({Array.from(new Set(pausedDesks.map((d) => d.pauseReason).filter(Boolean))).join(', ')}). Lane wait times below have updated automatically.
            </span>
          </div>
        </div>
      )}

      {/* Live Ordering Lanes */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Select a Service Lane</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Wait times update in real time with open registers, paused counters, and order pace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {canteenLanes.map((lane) => {
            const isPreferred = selectedCanteenLane === lane.type;
            const isTicketLane = activeCanteenTicket?.laneType === lane.type;
            const laneLabel =
              lane.type === 'express' ? 'Express' : lane.type === 'beverage' ? 'Cafe' : 'Hot Kitchen';

            return (
              <div
                key={lane.id}
                onClick={() => setSelectedCanteenLane(lane.type)}
                className={`rounded-xl border bg-white p-5 flex flex-col justify-between gap-5 cursor-pointer transition-colors ${
                  isPreferred
                    ? 'border-indigo-600 ring-1 ring-indigo-200'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-semibold ${getStatusColor(lane.status)}`}>
                      {lane.activeCounters === 0 ? 'Paused' : lane.status}
                    </span>
                    <span className="text-slate-500 tabular-nums text-right">
                      {lane.activeCounters} open
                      {lane.pausedCount && lane.pausedCount > 0 ? (
                        <span className="text-amber-700 font-medium">
                          {' '}
                          · {lane.pausedCount} paused
                        </span>
                      ) : null}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900">{lane.name}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{lane.description}</p>

                  {lane.pauseReasons && lane.pauseReasons.length > 0 && (
                    <p className="text-[11px] font-medium text-amber-800 pt-0.5">
                      Pause reason: {lane.pauseReasons.join(', ')}
                    </p>
                  )}
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500 block">Est. wait</span>
                      <span className="text-base font-semibold text-slate-900 font-mono tabular-nums">
                        {lane.estimatedWait}m
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Ahead</span>
                      <span className="text-base font-semibold text-slate-900 font-mono tabular-nums">
                        {lane.queueLength}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Avg pace</span>
                      <span className="text-base font-semibold text-slate-900 font-mono tabular-nums">
                        {lane.averageServiceTime}m
                      </span>
                    </div>
                  </div>

                  {isTicketLane ? (
                    <div className="w-full py-2.5 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg inline-flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Active Ticket ({activeCanteenTicket?.ticketNumber})</span>
                    </div>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCanteenLane(lane.type);
                        joinQueue('canteen', laneLabel, lane.type);
                      }}
                      className={`w-full py-2.5 text-sm font-medium rounded-lg transition-colors ${
                        isPreferred
                          ? 'text-white bg-indigo-600 hover:bg-indigo-700'
                          : 'text-slate-900 bg-slate-100 hover:bg-indigo-600 hover:text-white'
                      }`}
                    >
                      Join {laneLabel} Queue
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Hourly Forecast */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              <span>Typical Wait Times Today</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Average minutes by hour from 8:00 AM to 6:00 PM
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <TrendingDown className="w-4 h-4 shrink-0" />
            <span>Lowest demand: {canteen.bestTimeWindow.start} – {canteen.bestTimeWindow.end} (~{canteen.bestTimeWindow.avgWait} min)</span>
          </div>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-11 gap-2 pt-2">
          {canteen.hourlyDemand.map((hour) => {
            const heightPct = Math.max(15, Math.min(100, Math.round((hour.waitTime / 26) * 100)));
            const barColor =
              hour.level === 'Very Busy'
                ? 'bg-rose-500'
                : hour.level === 'Busy'
                ? 'bg-amber-500'
                : hour.level === 'Moderate'
                ? 'bg-indigo-400'
                : 'bg-emerald-500';

            return (
              <div key={hour.hour} className="flex flex-col items-center gap-1.5">
                <span className="text-xs font-mono text-slate-700 tabular-nums">
                  {hour.waitTime}m
                </span>
                <div className="w-full h-24 bg-slate-100 rounded-md flex items-end overflow-hidden p-0.5">
                  <div
                    className={`w-full rounded-sm ${barColor} transition-all`}
                    style={{ height: `${heightPct}%` }}
                    title={`${hour.label}: ${hour.level} (${hour.waitTime} min wait)`}
                  />
                </div>
                <span className="text-[11px] text-slate-500">{hour.label}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
