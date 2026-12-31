import React, { useEffect } from 'react';
import { X, MapPin, CheckCircle2, AlertCircle } from 'lucide-react';
import { QueueTicket } from '../../types/queue';
import { TicketQRCode } from './TicketQRCode';

interface FullScreenPassModalProps {
  ticket: QueueTicket;
  onClose: () => void;
}

export const FullScreenPassModal: React.FC<FullScreenPassModalProps> = ({
  ticket,
  onClose,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const isCalled = ticket.status === 'called' || ticket.currentPosition === 0;
  const isSoon = !isCalled && ticket.currentPosition <= 3;

  const formattedIssuedTime = ticket.issuedAt
    ? new Date(ticket.issuedAt).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : ticket.joinTime;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Full-screen pass for ticket ${ticket.ticketNumber}`}
    >
      <div
        className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`px-6 py-4 flex items-center justify-between ${
            isCalled
              ? 'bg-emerald-600 text-white'
              : isSoon
              ? 'bg-amber-500 text-slate-950'
              : 'bg-slate-900 text-white'
          }`}
        >
          <span className="text-xs font-semibold tracking-wide uppercase">
            QueueLess Campus Pass
          </span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-black/15 transition-colors"
            aria-label="Close pass"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-7 flex flex-col items-center text-center space-y-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">{ticket.serviceName}</p>
            <h2 className="text-5xl font-bold tracking-tight font-mono tabular-nums text-slate-950">
              {ticket.ticketNumber}
            </h2>
            <p className="text-xs text-slate-600 inline-flex items-center justify-center gap-1 pt-0.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>{ticket.serviceLocation}</span>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white border-2 border-slate-900 shadow-xs">
            <TicketQRCode
              ticketNumber={ticket.ticketNumber}
              serviceName={ticket.serviceName}
              issuedAt={ticket.issuedAt}
              size={208}
            />
          </div>

          {isCalled ? (
            <div className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold inline-flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Proceed to Counter {ticket.counterAssigned || 1}</span>
            </div>
          ) : isSoon ? (
            <div className="w-full py-2.5 px-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-semibold inline-flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Position #{ticket.currentPosition} — Head to counter</span>
            </div>
          ) : (
            <div className="w-full grid grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] text-slate-500 block">Position</span>
                <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                  #{ticket.currentPosition}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] text-slate-500 block">Est. Wait</span>
                <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                  {ticket.estimatedWait} min
                </span>
              </div>
            </div>
          )}

          <div className="w-full pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>{ticket.studentName}</span>
            <span className="font-mono tabular-nums">{formattedIssuedTime}</span>
          </div>

          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
