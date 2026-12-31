export type ServiceId = 'canteen' | 'admin' | 'lab' | 'library' | 'helpdesk' | 'printing';

export type CongestionStatus = 'Low' | 'Moderate' | 'Busy' | 'Very Busy';

export type ConfidenceLevel = 'High' | 'Medium' | 'Low';

export interface HourlyDemand {
  hour: number;
  label: string;
  waitTime: number;
  students: number;
  level: CongestionStatus;
}

export interface BestTimeWindow {
  start: string;
  end: string;
  reason: string;
  avgWait: number;
}

export type PauseReason = 'Restocking' | 'Break' | 'Shift Change' | 'Maintenance';

export type CanteenLaneType = 'express' | 'hot_meal' | 'beverage';

export interface DeskState {
  deskNumber: number;
  status: 'active' | 'paused';
  servingTicket: string;
  pauseReason?: PauseReason;
  pausedAt?: string;
}

export interface NotificationPreferences {
  notifyFiveMinBefore: boolean;
  soundEnabled: boolean;
}

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'turn_now' | 'success';
  durationMs?: number;
}

export interface CampusService {
  id: ServiceId;
  name: string;
  shortName: string;
  category: string;
  location: string;
  buildingCode: string;
  floor: string;
  description: string;
  iconName: string;
  queueLength: number;
  activeCounters: number;
  maxCounters: number;
  averageServiceTime: number; // in minutes per student
  estimatedWait: number; // in minutes
  status: CongestionStatus;
  historicalSurgeFactor: number;
  hourlyDemand: HourlyDemand[];
  bestTimeWindow: BestTimeWindow;
  coordinates: { x: number; y: number };
  confidence: ConfidenceLevel;
  aiExplanation: string;
  currentServedTicket: string;
  totalServedToday: number;
  walkingMinutesFromQuad: number;
  desks?: DeskState[];
  noShowCount?: number;
}

export interface QueueTicket {
  id: string;
  ticketNumber: string;
  serviceId: ServiceId;
  serviceName: string;
  serviceLocation: string;
  studentName: string;
  studentId: string;
  initialPosition: number;
  currentPosition: number;
  joinTime: string;
  issuedAt?: string; // ISO timestamp for QR encoding and verification
  estimatedTurnTime: string;
  estimatedWait: number; // in minutes
  status: 'waiting' | 'almost_up' | 'called' | 'completed' | 'cancelled';
  counterAssigned?: number;
  laneType?: CanteenLaneType;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'alert' | 'turn_approach' | 'turn_now' | 'info' | 'optimization';
  ticketId?: string;
  serviceId?: ServiceId;
}

export interface ProductivitySuggestion {
  id: string;
  title: string;
  minTime: number;
  category: 'Study' | 'Quick Errand' | 'Wellness' | 'Campus Life';
  description: string;
  locationTag: string;
}

export interface BottleneckMetric {
  serviceId: ServiceId;
  serviceName: string;
  peakHour: string;
  maxQueueToday: number;
  avgWaitToday: number;
  counterDeficit: number;
  bottleneckSeverity: 'Critical' | 'Moderate' | 'Nominal';
  primaryCause: string;
}

export interface DemandHeatmapCell {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
  hour: number;
  hourLabel: string;
  intensity: number; // 0 - 100
  queueCount: number;
  status: CongestionStatus;
}

export interface CanteenLane {
  id: string;
  name: string;
  type: CanteenLaneType;
  description: string;
  queueLength: number;
  activeCounters: number;
  averageServiceTime: number; // minutes
  estimatedWait: number; // minutes
  status: CongestionStatus;
  pausedCount?: number;
  pauseReasons?: PauseReason[];
}

export interface MissingInformationDimension {
  id: string;
  title: string;
  whyItMatters: string;
  physicalLineReality: string;
  queueLessSolution: string;
  impactOnWait: string; // e.g. "Swings wait by 15-20 min"
  iconName: string;
}

export interface AIInsight {
  id: string;
  serviceId: ServiceId;
  type: 'bottleneck' | 'capacity' | 'pattern' | 'optimization';
  title: string;
  message: string;
  actionableRecommendation: string;
  impactMinutes: number;
  severity: 'high' | 'medium' | 'info';
}
