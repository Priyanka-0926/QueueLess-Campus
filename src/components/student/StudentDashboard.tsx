import React, { useState } from 'react';
import { Clock } from 'lucide-react';
import { useQueue } from '../../context/QueueContext';
import { CampusService } from '../../types/queue';
import { ServiceCard } from './ServiceCard';
import { ActiveTicketCard } from './ActiveTicketCard';
import { VirtualQueueModal } from './VirtualQueueModal';
import { ProductivityPanel } from './ProductivityPanel';
import { CompareServicesModal } from './CompareServicesModal';
import { CampusServiceMap } from '../map/CampusServiceMap';
import { CanteenUncertaintySolver } from '../canteen/CanteenUncertaintySolver';

interface StudentDashboardProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  currentTab,
  onSelectTab,
}) => {
  const { services, activeTicket, joinQueue, myTickets } = useQueue();
  const [selectedServiceForModal, setSelectedServiceForModal] = useState<CampusService | null>(null);

  const serviceList = Object.values(services);
  const totalWaiting = serviceList.reduce((sum, s) => sum + s.queueLength, 0);
  const avgWait = Math.round(
    serviceList.reduce((sum, s) => sum + s.estimatedWait, 0) / serviceList.length
  );
  const busyCount = serviceList.filter(
    (s) => s.status === 'Busy' || s.status === 'Very Busy'
  ).length;
  const shortestWaitService = [...serviceList].sort(
    (a, b) => a.estimatedWait - b.estimatedWait
  )[0];

  return (
    <div className="space-y-8 pb-6 md:pb-16">
      {activeTicket && currentTab !== 'tickets' && (
        <section aria-label="Active Ticket">
          <ActiveTicketCard
            ticket={activeTicket}
            onExploreProductivity={() => onSelectTab('productivity')}
          />
        </section>
      )}

      {currentTab === 'services' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Where do you need to go?
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Live wait times across campus. Join a virtual queue and arrive when it&apos;s your turn.
              </p>
            </div>

            <div className="flex items-center gap-6 text-sm shrink-0">
              <div>
                <span className="text-xs text-slate-500 block">Waiting now</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {totalWaiting}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Avg. wait</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {avgWait} min
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Status</span>
                <span className={`font-medium ${busyCount >= 3 ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {busyCount >= 3 ? 'Busy' : 'Normal'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {serviceList.map((service) => {
              const isEnqueued = myTickets.some(
                (t) =>
                  t.serviceId === service.id &&
                  (t.status === 'waiting' || t.status === 'almost_up' || t.status === 'called')
              );

              return (
                <ServiceCard
                  key={service.id}
                  service={service}
                  isEnqueued={isEnqueued}
                  onSelect={(s) => setSelectedServiceForModal(s)}
                  onJoinDirect={(s) => joinQueue(s.id)}
                />
              );
            })}
          </div>
        </div>
      )}

      {currentTab === 'canteen-solver' && <CanteenUncertaintySolver />}

      {currentTab === 'map' && (
        <CampusServiceMap onSelectService={(s) => setSelectedServiceForModal(s)} />
      )}

      {currentTab === 'compare' && (
        <CompareServicesModal onSelectService={(s) => setSelectedServiceForModal(s)} />
      )}

      {currentTab === 'productivity' && <ProductivityPanel />}

      {currentTab === 'tickets' && (
        <div className="space-y-6">
          <div className="border-b border-slate-200 pb-5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Tickets</h1>
            <p className="text-sm text-slate-500 mt-1">
              Track your position, scannable QR pass, and estimated turn time.
            </p>
          </div>

          {myTickets.length === 0 ? (
            <div className="p-8 sm:p-12 text-center bg-white rounded-xl border border-slate-200 space-y-4">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">No active queue tickets</h3>
                <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                  Skip standing in line. Grab a virtual spot and get alerted before your turn.
                </p>
              </div>
              {shortestWaitService && (
                <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    onClick={() => setSelectedServiceForModal(shortestWaitService)}
                    className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
                  >
                    Go to {shortestWaitService.shortName} ({shortestWaitService.estimatedWait}m wait)
                  </button>
                  <button
                    onClick={() => onSelectTab('services')}
                    className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-200 bg-white rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    Browse All Services
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {myTickets.map((t) => (
                <ActiveTicketCard
                  key={t.id}
                  ticket={t}
                  onExploreProductivity={() => onSelectTab('productivity')}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {selectedServiceForModal && (
        <VirtualQueueModal
          service={selectedServiceForModal}
          onClose={() => setSelectedServiceForModal(null)}
          onOpenProductivity={() => onSelectTab('productivity')}
        />
      )}
    </div>
  );
};
