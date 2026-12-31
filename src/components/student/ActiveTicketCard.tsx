import React, { useState } from 'react';
import {
  MapPin,
  CheckCircle2,
  AlertCircle,
  LogOut,
  ArrowRight,
  Maximize2,
  Bell,
  Volume2,
  VolumeX,
  PauseCircle,
} from 'lucide-react';
import { useQueue } from '../../context/QueueContext';
import { QueueTicket } from '../../types/queue';
import { TicketQRCode } from './TicketQRCode';
import { FullScreenPassModal } from './FullScreenPassModal';

interface ActiveTicketCardProps {
  ticket: QueueTicket;
  onExploreProductivity?: () => void;
}

export const ActiveTicketCard: React.FC<ActiveTicketCardProps> = ({
  ticket,
  onExploreProductivity,
}) => {
  const { leaveQueue, services, notificationPrefs, updateNotificationPrefs } = useQueue();
  const [showFullScreen, setShowFullScreen] = useState(false);

  const service = services[ticket.serviceId];
  const desks = service?.desks || [];
  const openCounters = desks.length > 0 ? desks.filter((d) => d.status === 'active').length : service?.activeCounters || 1;
  const pausedDesks = desks.filter((d) => d.status === 'paused');

  const total = Math.max(1, ticket.initialPosition);
  const servedCount = Math.max(0, total - ticket.currentPosition);
  const progressPercent = Math.min(100, Math.round((servedCount / total) * 100));

  const isCalled = ticket.status === 'called' || ticket.currentPosition === 0;
  const isNearTurn = !isCalled && ticket.currentPosition <= 3;

  return (
    <>
      <div
        className={`rounded-xl border p-5 sm:p-6 transition-colors ${
          isCalled
            ? 'bg-emerald-50/60 border-emerald-300 ring-1 ring-emerald-200'
            : isNearTurn
            ? 'bg-amber-50/50 border-amber-300 ring-1 ring-amber-200/80'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500">
              <span className="font-semibold text-indigo-700">Active Ticket</span>
              <span aria-hidden="true">·</span>
              <span>Issued {ticket.joinTime}</span>

              {isCalled && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Your turn now
                </span>
              )}
              {isNearTurn && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  {ticket.currentPosition === 1
                    ? 'Next in line'
                    : `${ticket.currentPosition} away`}
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-3 sm:gap-4 flex-wrap">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                {ticket.ticketNumber}
              </h2>
              <span className="text-sm font-medium text-slate-800">{ticket.serviceName}</span>
            </div>

            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{ticket.serviceLocation}</span>
            </p>

            {pausedDesks.length > 0 && (
              <p className="text-xs text-amber-800 flex items-center gap-1.5 pt-0.5">
                <PauseCircle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {openCounters === 0
                    ? 'Counters temporarily paused — wait times will resume shortly.'
                    : `${pausedDesks.length} ${pausedDesks.length === 1 ? 'counter' : 'counters'} paused (${Array.from(new Set(pausedDesks.map((d) => d.pauseReason).filter(Boolean))).join(', ')}) — wait time adjusted.`}
                </span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4 sm:gap-6 lg:border-x lg:border-slate-100 lg:px-6">
            <div>
              <span className="text-xs text-slate-500 block">Position</span>
              <span className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
                {isCalled ? 'Now' : `#${ticket.currentPosition}`}
              </span>
            </div>

            <div>
              <span className="text-xs text-slate-500 block">Est. Wait</span>
              <span className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
                {isCalled ? '0m' : `${ticket.estimatedWait}m`}
              </span>
            </div>

            <div>
              <span className="text-xs text-slate-500 block">
                {ticket.counterAssigned ? 'Counter' : 'Est. Turn'}
              </span>
              <span className="text-xl font-semibold text-indigo-700 font-mono tabular-nums">
                {ticket.counterAssigned ? `#${ticket.counterAssigned}` : ticket.estimatedTurnTime}
              </span>
            </div>
          </div>

          {/* Crisp Scannable QR Code + Full-Screen Pass Action */}
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setShowFullScreen(true)}
              className="p-2 bg-white rounded-xl border border-slate-200 hover:border-slate-400 transition-colors shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              aria-label="Enlarge QR pass for counter scanning"
              title="Tap to open full-screen pass"
            >
              <TicketQRCode
                ticketNumber={ticket.ticketNumber}
                serviceName={ticket.serviceName}
                issuedAt={ticket.issuedAt}
                size={88}
              />
            </button>

            <div className="flex flex-col items-start gap-1.5">
              <button
                type="button"
                onClick={() => setShowFullScreen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Show Full-Screen Pass</span>
              </button>
              <span className="text-[11px] text-slate-500 pl-0.5">
                Ready for counter scan
              </span>
            </div>
          </div>
        </div>

        {/* Live Progress */}
        <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            {isCalled ? (
              <span className="text-emerald-700 inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Your turn. Proceed to Counter {ticket.counterAssigned || 1}.
              </span>
            ) : isNearTurn ? (
              <span className="text-amber-800 inline-flex items-center gap-1.5 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Almost your turn. Head toward {ticket.serviceLocation}.
              </span>
            ) : (
              <span className="text-slate-600">
                You don&apos;t need to stand in line — we&apos;ll alert you as your turn approaches.
                {service ? ` (${openCounters} active)` : ''}
              </span>
            )}
            <span className="font-mono text-slate-500 tabular-nums shrink-0">{progressPercent}%</span>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isCalled
                  ? 'bg-emerald-500'
                  : isNearTurn
                  ? 'bg-amber-500'
                  : 'bg-indigo-600'
              }`}
              style={{ width: `${Math.max(4, progressPercent)}%` }}
            />
          </div>
        </div>

        {/* Notification Preferences + Actions */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <button
                type="button"
                role="switch"
                aria-checked={notificationPrefs.notifyFiveMinBefore}
                onClick={() =>
                  updateNotificationPrefs({
                    notifyFiveMinBefore: !notificationPrefs.notifyFiveMinBefore,
                  })
                }
                className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  notificationPrefs.notifyFiveMinBefore ? 'bg-indigo-600' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transform transition-transform mt-0.5 ${
                    notificationPrefs.notifyFiveMinBefore ? 'translate-x-4.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
              <span className="text-xs font-medium text-slate-700 inline-flex items-center gap-1">
                <Bell className="w-3.5 h-3.5 text-slate-400" />
                Notify me 5 mins before turn
              </span>
            </label>

            <button
              type="button"
              onClick={() =>
                updateNotificationPrefs({ soundEnabled: !notificationPrefs.soundEnabled })
              }
              className={`inline-flex items-center gap-1 text-xs font-medium transition-colors ${
                notificationPrefs.soundEnabled
                  ? 'text-indigo-700'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              aria-pressed={notificationPrefs.soundEnabled}
            >
              {notificationPrefs.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span>{notificationPrefs.soundEnabled ? 'Chime on' : 'Chime off'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4">
            {onExploreProductivity && !isCalled && ticket.estimatedWait >= 8 && (
              <button
                onClick={onExploreProductivity}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
              >
                <span>Ways to use {ticket.estimatedWait}m</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={() => leaveQueue(ticket.id)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Leave queue</span>
            </button>
          </div>
        </div>
      </div>

      {showFullScreen && (
        <FullScreenPassModal ticket={ticket} onClose={() => setShowFullScreen(false)} />
      )}
    </>
  );
};
