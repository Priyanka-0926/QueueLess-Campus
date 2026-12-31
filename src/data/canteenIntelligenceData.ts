import { CanteenLane, MissingInformationDimension } from '../types/queue';

export const MISSING_INFORMATION_DIMENSIONS: MissingInformationDimension[] = [
  {
    id: 'headcount',
    title: '1. True Headcount Ahead (Not Just Physical Line Length)',
    whyItMatters:
      'Physical lines are deceptive: people stand with friends, lines snake behind pillars or outside doors, and groups order on a single transaction.',
    physicalLineReality:
      'The student only sees a visual clump of people. They cannot tell if there are 8 orders or 28 orders ahead of them.',
    queueLessSolution:
      'Real-time digital headcount: Exactly 18 active tickets ahead with unique sequential ticket IDs (e.g., C-064 to C-082).',
    impactOnWait: 'Can swing perception by ±12 minutes',
    iconName: 'Users',
  },
  {
    id: 'counters',
    title: '2. Active Service Windows & Staffing Capacity',
    whyItMatters:
      'The number of open registers determines overall queue throughput. If 2 counters are open vs. 4, wait time doubles instantly.',
    physicalLineReality:
      'From the back of the queue, the student cannot see which registers are active or if a cashier just stepped away for restocking.',
    queueLessSolution:
      'Live counter status telemetry: "3 of 5 service registers active" with immediate operational capacity indicators.',
    impactOnWait: 'Halves or doubles wait time (5 min vs 20 min)',
    iconName: 'Layers',
  },
  {
    id: 'service_time',
    title: '3. Order Complexity & Average Service Velocity',
    whyItMatters:
      'A bottled drink takes 25 seconds; a custom wok bowl or meal-plan balance inquiry takes 3 to 5 minutes per person.',
    physicalLineReality:
      'The student has zero information on what the people ahead of them are ordering.',
    queueLessSolution:
      'Transaction-weighted velocity calculation: Real-time service velocity tracks 2.2 min/person for hot food vs 45 sec for express kiosks.',
    impactOnWait: 'Can 4x the total waiting duration',
    iconName: 'Clock',
  },
  {
    id: 'lecture_surge',
    title: '4. Upcoming Class Dismissal Surges',
    whyItMatters:
      'Campus queues are non-linear: a 300-student lecture ending at 12:15 PM will suddenly trigger a 300% queue spike.',
    physicalLineReality:
      'A student joining at 12:12 PM thinks the line is short, only to be overwhelmed by a wave of incoming arrivals.',
    queueLessSolution:
      'Algorithmic surge multiplier tied to campus timetable: Flags +32% lunch peak surge and recommends visiting at 1:30 PM lull.',
    impactOnWait: 'Turns a 6-min wait into a 28-min wait in 5 minutes',
    iconName: 'TrendingUp',
  },
  {
    id: 'express_separation',
    title: '5. Lane Disaggregation (Express vs Cooked)',
    whyItMatters:
      'Single physical queues force quick grab-and-go students to stand behind complex cooked meal orders.',
    physicalLineReality:
      'Everyone is lumped into one physical corridor regardless of what they want to purchase.',
    queueLessSolution:
      'Disaggregated virtual queues: Grab & Go Express (3 min wait) vs. Hot Kitchen Stations (16 min wait).',
    impactOnWait: 'Saves quick buyers 15-25 minutes of unnecessary standing',
    iconName: 'Split',
  },
  {
    id: 'realtime_velocity',
    title: '6. Live Movement Velocity & Turn Notification',
    whyItMatters:
      'Without a feedback loop, waiting students experience severe anxiety and perceived wait times feel 2-3x longer than actual.',
    physicalLineReality:
      'The student is trapped standing in place with zero visibility into whether the line moved in the last 4 minutes.',
    queueLessSolution:
      'Dynamic countdown timer, progress bar, and "Turn Approaches" push alerts so students can sit comfortably elsewhere.',
    impactOnWait: 'Zero standing required; 100% time reclaimed',
    iconName: 'Bell',
  },
];

export const CANTEEN_LANES_DATA: CanteenLane[] = [
  {
    id: 'lane-express',
    name: 'Express Grab & Go (Beverages, Salads, Sandwiches)',
    type: 'express',
    description: 'Pre-packaged items, cold brew, bakery pastries, and automated barcode checkout.',
    queueLength: 4,
    activeCounters: 2,
    averageServiceTime: 0.8, // 48 seconds
    estimatedWait: 3,
    status: 'Low',
  },
  {
    id: 'lane-hotmeal',
    name: 'Hot Kitchen & Daily Chef Specials',
    type: 'hot_meal',
    description: 'Made-to-order entrees, grill station, noodle bowls, and hot buffet plates.',
    queueLength: 19,
    activeCounters: 2,
    averageServiceTime: 2.4, // ~2.4 minutes
    estimatedWait: 22,
    status: 'Busy',
  },
  {
    id: 'lane-cafe',
    name: 'Barista Coffee & Smoothie Counter',
    type: 'beverage',
    description: 'Fresh espresso beverages, matcha lattes, and blended fruit smoothies.',
    queueLength: 7,
    activeCounters: 1,
    averageServiceTime: 1.5, // 90 seconds
    estimatedWait: 8,
    status: 'Moderate',
  },
];

export interface ScenarioDefinition {
  title: string;
  badge: string;
  badgeColor: string;
  waitResult: string;
  headcount: number;
  counters: number;
  avgTime: number;
  surge: number;
  summary: string;
}

export const CANTEEN_SCENARIOS: Record<'five_min' | 'fifteen_min' | 'thirty_min', ScenarioDefinition> = {
  five_min: {
    title: 'Optimal Flow (Off-Peak Period)',
    badge: 'Express Window (~5m)',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    waitResult: '4.8 Minutes',
    headcount: 6,
    counters: 3,
    avgTime: 1.2,
    surge: 1.0,
    summary:
      'Low headcount (6 ahead), all 3 registers fully staffed, predominantly grab-and-go orders, baseline campus arrival pace.',
  },
  fifteen_min: {
    title: 'Current Live Operations (Mid-Day)',
    badge: 'Standard Operations (~16m)',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    waitResult: '15.8 Minutes',
    headcount: 18,
    counters: 3,
    avgTime: 2.2,
    surge: 1.32,
    summary:
      '18 students in queue, 3 operational registers, mixed hot meals and cold beverages, standard +32% lunchtime surge.',
  },
  thirty_min: {
    title: 'Peak Rush Hours (High Congestion)',
    badge: 'Heavy Congestion (~34m)',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-300',
    waitResult: '33.6 Minutes',
    headcount: 28,
    counters: 2,
    avgTime: 3.2,
    surge: 1.5,
    summary:
      'High student volume (28 ahead), 2 active registers, custom kitchen orders, post-lecture dismissal peak surge (+50%).',
  },
};
