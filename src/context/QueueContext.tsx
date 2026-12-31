import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import {
  CampusService,
  QueueTicket,
  NotificationItem,
  ServiceId,
  AIInsight,
  DeskState,
  PauseReason,
  CanteenLane,
  CanteenLaneType,
  NotificationPreferences,
  ToastItem,
} from '../types/queue';
import { INITIAL_SERVICES_DATA } from '../data/mockCampusData';
import { CANTEEN_LANES_DATA } from '../data/canteenIntelligenceData';
import {
  calculateEstimatedWait,
  determineCongestionStatus,
  evaluateConfidence,
  generateWaitExplanation,
  generateCampusAIInsights,
} from '../services/aiPredictionEngine';
import { playNotificationChime } from '../utils/chime';

const STORAGE_KEY = 'queueless_campus_v1';

interface StudentProfile {
  name: string;
  id: string;
  major: string;
  year: string;
  avatar: string;
}

interface AdminProfile {
  name: string;
  title: string;
  department: string;
}

interface PersistedState {
  services?: Partial<Record<ServiceId, Partial<CampusService>>>;
  myTickets?: QueueTicket[];
  currentRole?: 'student' | 'admin';
  selectedCanteenLane?: CanteenLaneType;
  notificationPrefs?: NotificationPreferences;
  notifications?: NotificationItem[];
}

interface QueueContextType {
  services: Record<ServiceId, CampusService>;
  canteenLanes: CanteenLane[];
  selectedCanteenLane: CanteenLaneType;
  myTickets: QueueTicket[];
  activeTicket: QueueTicket | null;
  notifications: NotificationItem[];
  unreadNotificationCount: number;
  notificationPrefs: NotificationPreferences;
  toasts: ToastItem[];
  currentRole: 'student' | 'admin';
  studentProfile: StudentProfile;
  adminProfile: AdminProfile;
  aiInsights: AIInsight[];

  setRole: (role: 'student' | 'admin') => void;
  setSelectedCanteenLane: (lane: CanteenLaneType) => void;
  updateNotificationPrefs: (prefs: Partial<NotificationPreferences>) => void;
  dismissToast: (id: string) => void;
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  joinQueue: (serviceId: ServiceId, label?: string, laneType?: CanteenLaneType) => QueueTicket;
  leaveQueue: (ticketId: string) => void;
  advanceQueue: (serviceId?: ServiceId) => void;
  callNextAtDesk: (serviceId: ServiceId, deskNumber: number) => void;
  markNoShow: (serviceId: ServiceId, deskNumber: number) => void;
  pauseCounter: (serviceId: ServiceId, deskNumber: number, reason: PauseReason) => void;
  resumeCounter: (serviceId: ServiceId, deskNumber: number) => void;
  updateServiceCapacity: (serviceId: ServiceId, newCounters: number, avgServiceTime?: number) => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  clearNotifications: () => void;
}

const DEFAULT_PREFS: NotificationPreferences = {
  notifyFiveMinBefore: true,
  soundEnabled: false,
};

const DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-admin-alert',
    title: 'High Demand: Administration Office',
    message: 'Estimated wait is currently ~34 min. Recommended visit window: 1:00 PM – 2:30 PM.',
    timestamp: '5 min ago',
    read: false,
    type: 'alert',
    serviceId: 'admin',
  },
];

function parseTicketParts(ticket: string): { prefix: string; num: number } {
  const parts = ticket.split('-');
  const prefix = parts[0] || 'Q';
  const num = parseInt(parts[1] || '40', 10);
  return { prefix, num: Number.isNaN(num) ? 40 : num };
}

function formatTicketCode(prefix: string, num: number): string {
  return `${prefix}-${String(Math.max(1, num)).padStart(3, '0')}`;
}

function buildInitialDesks(service: CampusService): DeskState[] {
  const { prefix, num } = parseTicketParts(service.currentServedTicket);
  const count = Math.max(1, service.activeCounters);
  return Array.from({ length: count }, (_, idx) => ({
    deskNumber: idx + 1,
    status: 'active',
    servingTicket: formatTicketCode(prefix, Math.max(1, num - idx)),
  }));
}

function syncDesksWithCount(service: CampusService, targetCount: number): DeskState[] {
  const current = service.desks && service.desks.length > 0 ? service.desks : buildInitialDesks(service);
  const safeCount = Math.max(1, targetCount);
  if (current.length === safeCount) return current;
  if (current.length > safeCount) return current.slice(0, safeCount);

  const { prefix, num } = parseTicketParts(service.currentServedTicket);
  const next = [...current];
  for (let i = current.length; i < safeCount; i++) {
    next.push({
      deskNumber: i + 1,
      status: 'active',
      servingTicket: formatTicketCode(prefix, num + (i - current.length + 1)),
    });
  }
  return next;
}

function getEffectiveCounters(service: CampusService): number {
  const desks = service.desks && service.desks.length > 0 ? service.desks : buildInitialDesks(service);
  return desks.filter((d) => d.status === 'active').length;
}

function getPausedDesks(service: CampusService): DeskState[] {
  const desks = service.desks && service.desks.length > 0 ? service.desks : [];
  return desks.filter((d) => d.status === 'paused');
}

function recomputeServiceMetrics(service: CampusService): CampusService {
  const desks = syncDesksWithCount(service, service.activeCounters);
  const activeOpenCount = desks.filter((d) => d.status === 'active').length;
  const pausedDesks = desks.filter((d) => d.status === 'paused');

  let estimatedWait: number;
  let aiExplanation: string;

  if (activeOpenCount === 0) {
    estimatedWait =
      service.queueLength > 0
        ? Math.max(
            service.estimatedWait,
            calculateEstimatedWait(
              service.queueLength,
              1,
              service.averageServiceTime,
              Math.max(1.5, service.historicalSurgeFactor)
            )
          )
        : 0;
    const reasons = Array.from(new Set(pausedDesks.map((d) => d.pauseReason).filter(Boolean))).join(', ');
    aiExplanation = `All counters are temporarily paused${reasons ? ` (${reasons})` : ''}. Wait times will resume once a desk reopens.`;
  } else {
    estimatedWait = calculateEstimatedWait(
      service.queueLength,
      activeOpenCount,
      service.averageServiceTime,
      service.historicalSurgeFactor
    );
    const baseExplanation = generateWaitExplanation(
      service.name,
      service.queueLength,
      service.historicalSurgeFactor,
      activeOpenCount,
      estimatedWait
    );
    if (pausedDesks.length > 0) {
      const reasons = Array.from(new Set(pausedDesks.map((d) => d.pauseReason).filter(Boolean))).join(', ');
      aiExplanation = `${pausedDesks.length} ${pausedDesks.length === 1 ? 'counter is' : 'counters are'} paused${reasons ? ` (${reasons})` : ''}. ${baseExplanation}`;
    } else {
      aiExplanation = baseExplanation;
    }
  }

  const status =
    activeOpenCount === 0 && service.queueLength > 0
      ? 'Very Busy'
      : determineCongestionStatus(estimatedWait, service.queueLength);
  const { confidence } = evaluateConfidence(
    service.queueLength,
    Math.max(1, activeOpenCount),
    service.historicalSurgeFactor
  );

  return {
    ...service,
    desks,
    noShowCount: service.noShowCount ?? 0,
    estimatedWait,
    status,
    confidence,
    aiExplanation,
  };
}

function hydrateInitialServices(saved?: Partial<Record<ServiceId, Partial<CampusService>>>): Record<ServiceId, CampusService> {
  const result = {} as Record<ServiceId, CampusService>;
  (Object.keys(INITIAL_SERVICES_DATA) as ServiceId[]).forEach((id) => {
    const base = INITIAL_SERVICES_DATA[id];
    const override = saved?.[id];
    const merged: CampusService = {
      ...base,
      ...(override || {}),
      // Always keep non-serializable or static metadata authoritative from INITIAL_SERVICES_DATA
      hourlyDemand: base.hourlyDemand,
      bestTimeWindow: base.bestTimeWindow,
      coordinates: base.coordinates,
    };
    merged.desks =
      override?.desks && override.desks.length > 0
        ? override.desks
        : buildInitialDesks(merged);
    merged.activeCounters = Math.max(1, merged.desks.length);
    result[id] = recomputeServiceMetrics(merged);
  });
  return result;
}

function loadPersistedState(): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedState;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function formatTurnTime(waitMinutes: number): string {
  const turnTimeDate = new Date(Date.now() + waitMinutes * 60 * 1000);
  const hours = turnTimeDate.getHours();
  const minutes = turnTimeDate.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const formattedHours = hours % 12 || 12;
  const formattedMinutes = minutes < 10 ? `0${minutes}` : `${minutes}`;
  return `${formattedHours}:${formattedMinutes} ${ampm}`;
}

const QueueContext = createContext<QueueContextType | undefined>(undefined);

export const QueueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const persistedRef = useRef<PersistedState | null | undefined>(undefined);
  if (persistedRef.current === undefined) {
    persistedRef.current = typeof window !== 'undefined' ? loadPersistedState() : null;
  }
  const initialSaved = persistedRef.current;

  const [services, setServices] = useState<Record<ServiceId, CampusService>>(() =>
    hydrateInitialServices(initialSaved?.services)
  );
  const [myTickets, setMyTickets] = useState<QueueTicket[]>(() =>
    Array.isArray(initialSaved?.myTickets) ? initialSaved.myTickets : []
  );
  const [currentRole, setCurrentRole] = useState<'student' | 'admin'>(() =>
    initialSaved?.currentRole === 'admin' ? 'admin' : 'student'
  );
  const [selectedCanteenLane, setSelectedCanteenLaneState] = useState<CanteenLaneType>(() =>
    initialSaved?.selectedCanteenLane === 'express' ||
    initialSaved?.selectedCanteenLane === 'hot_meal' ||
    initialSaved?.selectedCanteenLane === 'beverage'
      ? initialSaved.selectedCanteenLane
      : 'hot_meal'
  );
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>(() => ({
    ...DEFAULT_PREFS,
    ...(initialSaved?.notificationPrefs || {}),
  }));
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    Array.isArray(initialSaved?.notifications) ? initialSaved.notifications : DEFAULT_NOTIFICATIONS
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Track which milestone alerts (#5, #2, #1) have already fired per ticket
  const notifiedMilestonesRef = useRef<Record<string, Set<string>>>({});
  const prefsRef = useRef(notificationPrefs);
  prefsRef.current = notificationPrefs;

  const [studentProfile] = useState<StudentProfile>({
    name: 'Maya Chen',
    id: 'CS-2024-8831',
    major: 'Computer Science',
    year: 'Junior',
    avatar: 'MC',
  });

  const [adminProfile] = useState<AdminProfile>({
    name: 'Dr. Marcus Vance',
    title: 'Director of Campus Operations',
    department: 'Academic Facilities & Registrar',
  });

  // Persist key state cleanly to localStorage
  useEffect(() => {
    try {
      const compactServices = {} as Partial<Record<ServiceId, Partial<CampusService>>>;
      (Object.keys(services) as ServiceId[]).forEach((id) => {
        const s = services[id];
        compactServices[id] = {
          queueLength: s.queueLength,
          activeCounters: s.activeCounters,
          averageServiceTime: s.averageServiceTime,
          currentServedTicket: s.currentServedTicket,
          totalServedToday: s.totalServedToday,
          desks: s.desks,
          noShowCount: s.noShowCount ?? 0,
        };
      });

      const payload: PersistedState = {
        services: compactServices,
        myTickets,
        currentRole,
        selectedCanteenLane,
        notificationPrefs,
        notifications: notifications.slice(0, 30),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [services, myTickets, currentRole, selectedCanteenLane, notificationPrefs, notifications]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const item: ToastItem = { ...toast, id };
      setToasts((prev) => [...prev.slice(-2), item]);

      const duration = toast.durationMs ?? (toast.type === 'turn_now' ? 8000 : 5500);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    },
    []
  );

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const activeTicket = useMemo(() => {
    return (
      myTickets.find(
        (t) => t.status === 'waiting' || t.status === 'almost_up' || t.status === 'called'
      ) || null
    );
  }, [myTickets]);

  const aiInsights = useMemo(() => {
    return generateCampusAIInsights(services);
  }, [services]);

  // Dynamically derive Canteen Lanes from live canteen service & paused desks
  const canteenLanes = useMemo<CanteenLane[]>(() => {
    const canteen = services.canteen;
    const baseQueueTotal = CANTEEN_LANES_DATA.reduce((sum, l) => sum + l.queueLength, 0);
    const pausedDesks = getPausedDesks(canteen);
    const baseTotalCounters = CANTEEN_LANES_DATA.reduce((sum, l) => sum + l.activeCounters, 0);
    const liveOpenCounters = getEffectiveCounters(canteen);
    const pausedTotal = Math.max(0, pausedDesks.length);

    // Distribute paused counter impact cleanly across lanes (hot meal first, then beverage, then express)
    const pauseAllocation: Record<CanteenLaneType, number> = {
      express: 0,
      hot_meal: 0,
      beverage: 0,
    };
    const allocationOrder: CanteenLaneType[] = ['hot_meal', 'beverage', 'express'];
    let remainingPaused = pausedTotal;
    let cursor = 0;
    while (remainingPaused > 0 && cursor < 12) {
      const targetType = allocationOrder[cursor % allocationOrder.length];
      const laneBase = CANTEEN_LANES_DATA.find((l) => l.type === targetType);
      if (laneBase && pauseAllocation[targetType] < laneBase.activeCounters) {
        pauseAllocation[targetType] += 1;
        remainingPaused -= 1;
      }
      cursor += 1;
    }

    const totalOpenBonus = Math.max(0, liveOpenCounters - baseTotalCounters);

    return CANTEEN_LANES_DATA.map((lane) => {
      const share = baseQueueTotal > 0 ? lane.queueLength / baseQueueTotal : 1 / 3;
      const liveQueue = Math.max(0, Math.round(canteen.queueLength * share));
      const lanePaused = pauseAllocation[lane.type];
      const bonus = lane.type === 'hot_meal' ? totalOpenBonus : 0;
      const effectiveCounters = Math.max(0, lane.activeCounters + bonus - lanePaused);

      const estimatedWait =
        effectiveCounters === 0
          ? Math.max(
              calculateEstimatedWait(
                liveQueue,
                1,
                lane.averageServiceTime,
                Math.max(1.5, canteen.historicalSurgeFactor)
              ),
              10
            )
          : calculateEstimatedWait(
              liveQueue,
              effectiveCounters,
              lane.averageServiceTime,
              canteen.historicalSurgeFactor
            );

      const status =
        effectiveCounters === 0 && liveQueue > 0
          ? 'Very Busy'
          : determineCongestionStatus(estimatedWait, liveQueue);

      const pauseReasons =
        lanePaused > 0
          ? Array.from(new Set(pausedDesks.map((d) => d.pauseReason).filter(Boolean) as PauseReason[]))
          : [];

      return {
        ...lane,
        queueLength: liveQueue,
        activeCounters: effectiveCounters,
        estimatedWait,
        status,
        pausedCount: lanePaused,
        pauseReasons,
      };
    });
  }, [services.canteen]);

  const addNotification = useCallback(
    (notif: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
      const newNotif: NotificationItem = {
        ...notif,
        id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        timestamp: 'Just now',
        read: false,
      };
      setNotifications((prev) => [newNotif, ...prev]);
    },
    []
  );

  const updateNotificationPrefs = useCallback((prefs: Partial<NotificationPreferences>) => {
    setNotificationPrefs((prev) => ({ ...prev, ...prefs }));
  }, []);

  const setSelectedCanteenLane = useCallback((lane: CanteenLaneType) => {
    setSelectedCanteenLaneState(lane);
  }, []);

  // Helper to advance tickets for a service and trigger milestone alerts (#5, #2, #1/called)
  const triggerTicketMilestone = useCallback(
    (ticket: QueueTicket, nextPos: number, nextWait: number, service: CampusService, assignedCounter?: number) => {
      if (!notifiedMilestonesRef.current[ticket.id]) {
        notifiedMilestonesRef.current[ticket.id] = new Set();
      }
      const seen = notifiedMilestonesRef.current[ticket.id];
      const prefs = prefsRef.current;

      if ((nextPos === 1 || nextPos === 0) && !seen.has('1')) {
        seen.add('1');
        const counter = assignedCounter || 1;
        const msg = `Your turn now at Counter ${counter} (${service.location}).`;
        addNotification({
          title: `Your turn: ${ticket.ticketNumber}`,
          message: msg,
          type: 'turn_now',
          ticketId: ticket.id,
          serviceId: ticket.serviceId,
        });
        addToast({
          title: `Ticket ${ticket.ticketNumber} — Your turn now`,
          message: msg,
          type: 'turn_now',
        });
        if (prefs.soundEnabled) playNotificationChime(true);
      } else if (nextPos === 2 && !seen.has('2')) {
        seen.add('2');
        const msg = `You're #2 in line (~${nextWait} min remaining). Please head toward ${service.location}.`;
        addNotification({
          title: `Almost up: ${ticket.ticketNumber}`,
          message: msg,
          type: 'turn_approach',
          ticketId: ticket.id,
          serviceId: ticket.serviceId,
        });
        addToast({
          title: `Ticket ${ticket.ticketNumber} — #2 in line`,
          message: msg,
          type: 'warning',
        });
        if (prefs.soundEnabled) playNotificationChime(false);
      } else if (nextPos === 5 && !seen.has('5') && prefs.notifyFiveMinBefore) {
        seen.add('5');
        const msg = `5 people ahead (~${nextWait} min wait). Get ready to head to ${service.name}.`;
        addNotification({
          title: `Heads up: ${ticket.ticketNumber}`,
          message: msg,
          type: 'turn_approach',
          ticketId: ticket.id,
          serviceId: ticket.serviceId,
        });
        addToast({
          title: `Ticket ${ticket.ticketNumber} — 5 ahead`,
          message: msg,
          type: 'success',
        });
        if (prefs.soundEnabled) playNotificationChime(false);
      }
    },
    [addNotification, addToast]
  );

  // Recalculate ticket waits whenever service desk counts / pause states change
  const syncTicketsWithService = useCallback((updatedService: CampusService) => {
    const effective = Math.max(1, getEffectiveCounters(updatedService));
    setMyTickets((prev) =>
      prev.map((t) => {
        if (t.serviceId !== updatedService.id || t.status === 'called' || t.status === 'completed' || t.status === 'cancelled') {
          return t;
        }
        const nextWait = calculateEstimatedWait(
          t.currentPosition,
          effective,
          updatedService.averageServiceTime,
          getPausedDesks(updatedService).length === updatedService.desks?.length
            ? Math.max(1.5, updatedService.historicalSurgeFactor)
            : updatedService.historicalSurgeFactor
        );
        return {
          ...t,
          estimatedWait: nextWait,
          estimatedTurnTime: formatTurnTime(nextWait),
        };
      })
    );
  }, []);

  const joinQueue = useCallback(
    (serviceId: ServiceId, label?: string, laneType?: CanteenLaneType): QueueTicket => {
      const service = services[serviceId];
      const prefixMap: Record<ServiceId, string> = {
        canteen: 'C',
        admin: 'A',
        lab: 'L',
        library: 'B',
        helpdesk: 'H',
        printing: 'P',
      };
      const prefix = prefixMap[serviceId] || 'Q';
      const seq = service.queueLength + 1;
      const formattedSeq = seq < 100 ? `00${seq}`.slice(-3) : `${seq}`;
      const ticketNumber = `${prefix}-${formattedSeq}`;

      const effectiveCounters = Math.max(1, getEffectiveCounters(service));
      const initialPosition = service.queueLength + 1;
      const waitTime = calculateEstimatedWait(
        initialPosition,
        effectiveCounters,
        service.averageServiceTime,
        service.historicalSurgeFactor
      );

      const estimatedTurnTime = formatTurnTime(waitTime);
      const serviceName = label ? `${service.name} — ${label}` : service.name;
      const issuedAt = new Date().toISOString();

      if (serviceId === 'canteen' && laneType) {
        setSelectedCanteenLaneState(laneType);
      }

      const newTicket: QueueTicket = {
        id: `ticket-${Date.now()}`,
        ticketNumber,
        serviceId,
        serviceName,
        serviceLocation: service.location,
        studentName: studentProfile.name,
        studentId: studentProfile.id,
        initialPosition,
        currentPosition: initialPosition,
        joinTime: new Date(issuedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
        issuedAt,
        estimatedTurnTime,
        estimatedWait: waitTime,
        status: initialPosition <= 2 ? 'almost_up' : 'waiting',
        laneType,
      };

      setServices((prev) => {
        const target = prev[serviceId];
        const updated = recomputeServiceMetrics({
          ...target,
          queueLength: target.queueLength + 1,
        });
        return { ...prev, [serviceId]: updated };
      });

      setMyTickets((prev) => [newTicket, ...prev.filter((t) => t.serviceId !== serviceId)]);

      addNotification({
        title: `Ticket Issued: ${ticketNumber}`,
        message: `${serviceName} · Position #${initialPosition} · Estimated wait ~${waitTime} min.`,
        type: 'info',
        serviceId,
        ticketId: newTicket.id,
      });

      addToast({
        title: `Joined queue: ${ticketNumber}`,
        message: `${serviceName} · #${initialPosition} in line (~${waitTime} min wait).`,
        type: 'success',
      });

      return newTicket;
    },
    [services, studentProfile, addNotification, addToast]
  );

  const leaveQueue = useCallback(
    (ticketId: string) => {
      const ticket = myTickets.find((t) => t.id === ticketId);
      if (ticket) {
        setServices((prev) => {
          const target = prev[ticket.serviceId];
          const updated = recomputeServiceMetrics({
            ...target,
            queueLength: Math.max(0, target.queueLength - 1),
          });
          return { ...prev, [ticket.serviceId]: updated };
        });

        setMyTickets((prev) => prev.filter((t) => t.id !== ticketId));
        delete notifiedMilestonesRef.current[ticketId];

        addNotification({
          title: `Ticket Cancelled: ${ticket.ticketNumber}`,
          message: `You have left the queue for ${ticket.serviceName}.`,
          type: 'info',
          serviceId: ticket.serviceId,
        });
      }
    },
    [myTickets, addNotification]
  );

  const stepQueueInternal = useCallback(
    (serviceId: ServiceId, options?: { deskNumber?: number; isNoShow?: boolean }) => {
      const service = services[serviceId];
      if (!service) return;
      const openDesks = (service.desks || buildInitialDesks(service)).filter((d) => d.status === 'active');
      if (openDesks.length === 0) return; // Don't auto-advance while every counter is paused
      if (service.queueLength <= 0 && !options?.isNoShow) return;

      const chosenDesk = options?.deskNumber
        ? (service.desks || []).find((d) => d.deskNumber === options.deskNumber) || openDesks[0]
        : openDesks[Math.floor(Math.random() * openDesks.length)];

      const newQueueLength = Math.max(0, service.queueLength - 1);
      const newTotalServed = options?.isNoShow ? service.totalServedToday : service.totalServedToday + 1;
      const newNoShows = options?.isNoShow ? (service.noShowCount ?? 0) + 1 : (service.noShowCount ?? 0);

      const { prefix, num } = parseTicketParts(service.currentServedTicket);
      const nextServedTicket = formatTicketCode(prefix, num + 1);

      const updatedDesks = (service.desks || buildInitialDesks(service)).map((d) =>
        d.deskNumber === chosenDesk.deskNumber ? { ...d, servingTicket: nextServedTicket } : d
      );

      setServices((prev) => {
        const target = prev[serviceId];
        const updated = recomputeServiceMetrics({
          ...target,
          queueLength: newQueueLength,
          totalServedToday: newTotalServed,
          noShowCount: newNoShows,
          currentServedTicket: nextServedTicket,
          desks: updatedDesks,
        });
        return { ...prev, [serviceId]: updated };
      });

      const effectiveCounters = Math.max(1, openDesks.length);

      setMyTickets((prev) =>
        prev.map((t) => {
          if (t.serviceId !== serviceId || t.status === 'called' || t.status === 'completed' || t.status === 'cancelled') {
            return t;
          }
          const nextPos = Math.max(0, t.currentPosition - 1);
          const nextWait = calculateEstimatedWait(
            nextPos,
            effectiveCounters,
            service.averageServiceTime,
            service.historicalSurgeFactor
          );

          let nextStatus: QueueTicket['status'] = t.status;
          let assignedCounter = t.counterAssigned;

          if (nextPos === 0) {
            nextStatus = 'called';
            assignedCounter = chosenDesk.deskNumber;
          } else if (nextPos === 1) {
            nextStatus = 'almost_up';
            assignedCounter = chosenDesk.deskNumber;
          } else if (nextPos <= 2) {
            nextStatus = 'almost_up';
          }

          triggerTicketMilestone(t, nextPos, nextWait, service, assignedCounter || chosenDesk.deskNumber);

          return {
            ...t,
            currentPosition: nextPos,
            estimatedWait: nextWait,
            estimatedTurnTime: formatTurnTime(nextWait),
            status: nextStatus,
            counterAssigned: assignedCounter,
          };
        })
      );

      if (options?.isNoShow) {
        addToast({
          title: `No-show recorded · Counter ${chosenDesk.deskNumber}`,
          message: `Skipped missed ticket at ${service.shortName} and moved to ${nextServedTicket}.`,
          type: 'info',
        });
      }
    },
    [services, triggerTicketMilestone, addToast]
  );

  const advanceQueue = useCallback(
    (targetServiceId?: ServiceId) => {
      const serviceId = targetServiceId || activeTicket?.serviceId || 'admin';
      stepQueueInternal(serviceId);
    },
    [activeTicket, stepQueueInternal]
  );

  const callNextAtDesk = useCallback(
    (serviceId: ServiceId, deskNumber: number) => {
      const service = services[serviceId];
      if (!service) return;
      stepQueueInternal(serviceId, { deskNumber });
      if (service.queueLength > 0) {
        addToast({
          title: `Called next · ${service.shortName} Counter ${deskNumber}`,
          message: 'Queue position updated across campus displays.',
          type: 'success',
        });
      }
    },
    [services, stepQueueInternal, addToast]
  );

  const markNoShow = useCallback(
    (serviceId: ServiceId, deskNumber: number) => {
      stepQueueInternal(serviceId, { deskNumber, isNoShow: true });
    },
    [stepQueueInternal]
  );

  const pauseCounter = useCallback(
    (serviceId: ServiceId, deskNumber: number, reason: PauseReason) => {
      const target = services[serviceId];
      if (!target) return;
      const desks = syncDesksWithCount(target, target.activeCounters).map((d) =>
        d.deskNumber === deskNumber
          ? {
              ...d,
              status: 'paused' as const,
              pauseReason: reason,
              pausedAt: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
            }
          : d
      );
      const updated = recomputeServiceMetrics({ ...target, desks });
      setServices((prev) => ({ ...prev, [serviceId]: updated }));
      syncTicketsWithService(updated);

      addNotification({
        title: `Counter ${deskNumber} Paused: ${target.shortName}`,
        message: `Reason: ${reason}. Wait times recalculated automatically (${updated.estimatedWait} min est.).`,
        type: 'alert',
        serviceId,
      });

      addToast({
        title: `${target.shortName} Counter ${deskNumber} paused`,
        message: `${reason} · Wait time adjusted to ~${updated.estimatedWait} min.`,
        type: 'warning',
      });
    },
    [services, syncTicketsWithService, addNotification, addToast]
  );

  const resumeCounter = useCallback(
    (serviceId: ServiceId, deskNumber: number) => {
      const target = services[serviceId];
      if (!target) return;
      const desks = syncDesksWithCount(target, target.activeCounters).map((d) =>
        d.deskNumber === deskNumber
          ? {
              ...d,
              status: 'active' as const,
              pauseReason: undefined,
              pausedAt: undefined,
            }
          : d
      );
      const updated = recomputeServiceMetrics({ ...target, desks });
      setServices((prev) => ({ ...prev, [serviceId]: updated }));
      syncTicketsWithService(updated);

      addToast({
        title: `${target.shortName} Counter ${deskNumber} reopened`,
        message: `Wait time recalculated to ~${updated.estimatedWait} min.`,
        type: 'success',
      });
    },
    [services, syncTicketsWithService, addToast]
  );

  const updateServiceCapacity = useCallback(
    (serviceId: ServiceId, newCounters: number, avgServiceTime?: number) => {
      const target = services[serviceId];
      if (!target) return;
      const safeCount = Math.max(1, newCounters);
      const updatedDesks = syncDesksWithCount(target, safeCount);
      const updated = recomputeServiceMetrics({
        ...target,
        activeCounters: safeCount,
        desks: updatedDesks,
        averageServiceTime: avgServiceTime !== undefined ? avgServiceTime : target.averageServiceTime,
      });
      setServices((prev) => ({ ...prev, [serviceId]: updated }));
      syncTicketsWithService(updated);

      addNotification({
        title: 'Service Capacity Updated',
        message: `${target.name} is now operating with ${safeCount} counters.`,
        type: 'optimization',
        serviceId,
      });
    },
    [services, syncTicketsWithService, addNotification]
  );

  // Subtle live background refresh so queues move naturally
  useEffect(() => {
    const interval = window.setInterval(() => {
      const serviceKeys: ServiceId[] = ['canteen', 'admin', 'lab', 'library', 'helpdesk', 'printing'];
      const targetKey =
        activeTicket && Math.random() > 0.45
          ? activeTicket.serviceId
          : serviceKeys[Math.floor(Math.random() * serviceKeys.length)];

      if (Math.random() > 0.3) {
        stepQueueInternal(targetKey);
      } else {
        setServices((prev) => {
          const target = prev[targetKey];
          if (!target || target.queueLength >= 45) return prev;
          return {
            ...prev,
            [targetKey]: recomputeServiceMetrics({
              ...target,
              queueLength: target.queueLength + 1,
            }),
          };
        });
      }
    }, 10000);

    return () => window.clearInterval(interval);
  }, [activeTicket, stepQueueInternal]);

  const markNotificationAsRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  return (
    <QueueContext.Provider
      value={{
        services,
        canteenLanes,
        selectedCanteenLane,
        myTickets,
        activeTicket,
        notifications,
        unreadNotificationCount,
        notificationPrefs,
        toasts,
        currentRole,
        studentProfile,
        adminProfile,
        aiInsights,
        setRole: setCurrentRole,
        setSelectedCanteenLane,
        updateNotificationPrefs,
        dismissToast,
        addToast,
        joinQueue,
        leaveQueue,
        advanceQueue,
        callNextAtDesk,
        markNoShow,
        pauseCounter,
        resumeCounter,
        updateServiceCapacity,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        clearNotifications,
      }}
    >
      {children}
    </QueueContext.Provider>
  );
};

export const useQueue = (): QueueContextType => {
  const context = useContext(QueueContext);
  if (!context) {
    throw new Error('useQueue must be used within a QueueProvider');
  }
  return context;
};
