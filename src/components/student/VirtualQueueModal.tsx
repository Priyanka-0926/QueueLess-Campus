import React from 'react';
import { X, MapPin, TrendingDown, CheckCircle2, PauseCircle } from 'lucide-react';
import { useQueue } from '../../context/QueueContext';
import { CampusService } from '../../types/queue';

interface VirtualQueueModalProps {
  service: CampusService | null;
  onClose: () => void;
  onOpenProductivity: () => void;
}

export const VirtualQueueModal: React.FC<VirtualQueueModalProps> = ({
  service,
  onClose,
  onOpenProductivity,
}) => {
  const {
    services,
    canteenLanes,
    selectedCanteenLane,
    setSelectedCanteenLane,
    myTickets,
    joinQueue,
    leaveQueue,
  } = useQueue();

  if (!service) return null;

  // Always read live service metrics so Admin counter pauses update open modal immediately
  const liveService = services[service.id] || service;
  const desks = liveService.desks || [];
  const openCount = desks.length > 0 ? desks.filter((d) => d.status === 'active').length : liveService.activeCounters;
  const pausedDesks = desks.filter((d) => d.status === 'paused');

  const existingTicket = myTickets.find(
    (t) =>
      t.serviceId === liveService.id &&
      (t.status === 'waiting' || t.status === 'almost_up' || t.status === 'called')
  );

  const handleJoin = () => {
    if (liveService.id === 'canteen') {
      const laneLabel =
        selectedCanteenLane === 'express'
          ? 'Express'
          : selectedCanteenLane === 'beverage'
          ? 'Cafe'
          : 'Hot Kitchen';
      joinQueue(liveService.id, laneLabel, selectedCanteenLane);
    } else {
      joinQueue(liveService.id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl max-w-xl w-full border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">
              {liveService.category} · {liveService.buildingCode}
            </p>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5 truncate">{liveService.name}</h2>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{liveService.location}</span>
              <span aria-hidden="true">·</span>
              <span>{liveService.walkingMinutesFromQuad} min walk</span>
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {existingTicket && (
            <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200 flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-medium text-indigo-700 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Your active ticket
                </span>
                <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                  {existingTicket.ticketNumber}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Position #{existingTicket.currentPosition} · Est. turn {existingTicket.estimatedTurnTime}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2 shrink-0">
                <button
                  onClick={() => {
                    onClose();
                    onOpenProductivity();
                  }}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                >
                  Wait suggestions
                </button>
                <button
                  onClick={() => leaveQueue(existingTicket.id)}
                  className="text-xs font-medium text-slate-500 hover:text-rose-600"
                >
                  Leave queue
                </button>
              </div>
            </div>
          )}

          {pausedDesks.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
              <PauseCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                {openCount === 0
                  ? 'All counters are temporarily paused. Wait times will update once a desk reopens.'
                  : `${pausedDesks.length} ${pausedDesks.length === 1 ? 'counter is' : 'counters are'} currently paused (${Array.from(new Set(pausedDesks.map((d) => d.pauseReason).filter(Boolean))).join(', ')}). Estimated wait times have been adjusted automatically.`}
              </span>
            </div>
          )}

          {/* Core Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-100">
            <div>
              <span className="text-xs text-slate-500 block">In queue</span>
              <span className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
                {liveService.queueLength}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Est. wait</span>
              <span className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
                {liveService.estimatedWait}m
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Counters</span>
              <span className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
                {openCount}/{liveService.maxCounters}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Avg. pace</span>
              <span className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
                {liveService.averageServiceTime}m
              </span>
            </div>
          </div>

          {/* Wait Prediction Summary */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900">Wait Time Estimate</span>
              <span className="text-slate-500">{liveService.confidence} confidence</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{liveService.aiExplanation}</p>
          </div>

          {/* Live Canteen Lane Picker */}
          {liveService.id === 'canteen' && !existingTicket && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-900">Choose a lane</h3>
              <div className="space-y-2">
                {canteenLanes.map((lane) => {
                  const isSelected = selectedCanteenLane === lane.type;
                  return (
                    <button
                      key={lane.id}
                      onClick={() => setSelectedCanteenLane(lane.type)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/40'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{lane.name}</p>
                        <p className="text-xs text-slate-500">
                          {lane.queueLength} ahead · {lane.activeCounters} open
                          {lane.pausedCount && lane.pausedCount > 0 ? (
                            <span className="text-amber-700 font-medium">
                              {' '}
                              · {lane.pausedCount} paused
                              {lane.pauseReasons?.length ? ` (${lane.pauseReasons[0]})` : ''}
                            </span>
                          ) : null}
                        </p>
                      </div>
                      <span className="text-sm font-semibold font-mono text-slate-900 tabular-nums shrink-0">
                        {lane.estimatedWait}m
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Best Time to Visit */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">Best Time to Visit</h3>
              <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5" />
                {liveService.bestTimeWindow.start} – {liveService.bestTimeWindow.end} (~{liveService.bestTimeWindow.avgWait}m)
              </span>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
              {liveService.hourlyDemand.slice(0, 10).map((hour) => {
                const bg =
                  hour.level === 'Very Busy'
                    ? 'bg-rose-500 text-white'
                    : hour.level === 'Busy'
                    ? 'bg-amber-400 text-slate-900'
                    : hour.level === 'Moderate'
                    ? 'bg-blue-200 text-slate-900'
                    : 'bg-emerald-200 text-emerald-950';

                return (
                  <div
                    key={hour.hour}
                    className="flex flex-col items-center gap-1"
                    title={`${hour.label}: ${hour.level} (${hour.waitTime} min wait)`}
                  >
                    <div className={`w-full py-1.5 rounded text-center text-[11px] font-semibold font-mono tabular-nums ${bg}`}>
                      {hour.waitTime}m
                    </div>
                    <span className="text-[10px] text-slate-500">{hour.label.replace(' ', '')}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-4 sm:px-6 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors"
          >
            Close
          </button>

          {!existingTicket && (
            <button
              onClick={handleJoin}
              className="px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              Join Virtual Queue
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
