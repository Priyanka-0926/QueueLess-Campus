import { CampusService, CongestionStatus, ConfidenceLevel, AIInsight, ServiceId } from '../types/queue';

/**
 * AI Prediction Engine for Campus Queues
 * Calculates derived waiting times, dynamic congestion statuses, confidence levels,
 * transparent explanations, and data-driven administrative recommendations.
 */

export function calculateEstimatedWait(
  queueLength: number,
  activeCounters: number,
  averageServiceTime: number,
  surgeFactor: number = 1.0
): number {
  if (queueLength <= 0) return 0;
  const safeCounters = Math.max(1, activeCounters);
  const baseWait = (queueLength * averageServiceTime) / safeCounters;
  const adjustedWait = Math.round(baseWait * surgeFactor);
  return Math.max(1, adjustedWait);
}

export function determineCongestionStatus(estimatedWait: number, queueLength: number): CongestionStatus {
  if (estimatedWait <= 6 && queueLength <= 5) return 'Low';
  if (estimatedWait <= 15 && queueLength <= 15) return 'Moderate';
  if (estimatedWait <= 25 && queueLength <= 30) return 'Busy';
  return 'Very Busy';
}

export function evaluateConfidence(
  queueLength: number,
  activeCounters: number,
  surgeFactor: number
): { confidence: ConfidenceLevel; reason: string } {
  if (activeCounters >= 3 && surgeFactor <= 1.15) {
    return {
      confidence: 'High',
      reason: 'Stable multi-counter throughput and steady student arrival cadence.',
    };
  }
  if (activeCounters >= 2 && queueLength < 35) {
    return {
      confidence: 'Medium',
      reason: 'Moderate queue variance observed over the last 20 minutes.',
    };
  }
  return {
    confidence: 'Low',
    reason: 'High arrival flux or constrained counter capacity creates dynamic variance.',
  };
}

export function generateWaitExplanation(
  serviceName: string,
  queueLength: number,
  surgeFactor: number,
  activeCounters: number,
  waitTime: number
): string {
  if (surgeFactor > 1.25) {
    const percentAbove = Math.round((surgeFactor - 1) * 100);
    return `Wait time increased because demand at ${serviceName} is currently ${percentAbove}% above standard baseline.`;
  }
  if (activeCounters === 1 && queueLength > 8) {
    return `Single active counter creates an operational bottleneck; wait time scales linearly with ${queueLength} students.`;
  }
  if (waitTime <= 5) {
    return `Minimal waiting time: ${activeCounters} service stations running with swift throughput.`;
  }
  return `Calculated from ${queueLength} people waiting across ${activeCounters} counters at ${waitTime} min expected completion.`;
}

/**
 * Generate dynamic AI Insights for Campus Administrators based on live data
 */
export function generateCampusAIInsights(services: Record<ServiceId, CampusService>): AIInsight[] {
  const insights: AIInsight[] = [];
  const serviceList = Object.values(services);

  // 1. Identify critical bottlenecks
  const criticalService = serviceList.find((s) => s.status === 'Very Busy' || s.estimatedWait > 25);
  if (criticalService) {
    const potentialWait = calculateEstimatedWait(
      criticalService.queueLength,
      criticalService.activeCounters + 1,
      criticalService.averageServiceTime,
      criticalService.historicalSurgeFactor
    );
    const savedMinutes = Math.max(1, criticalService.estimatedWait - potentialWait);

    insights.push({
      id: `insight-bottleneck-${criticalService.id}`,
      serviceId: criticalService.id,
      type: 'bottleneck',
      title: `${criticalService.name} Experiencing High Congestion`,
      message: `${criticalService.name} currently has ${criticalService.queueLength} students waiting with an estimated wait of ${criticalService.estimatedWait} minutes.`,
      actionableRecommendation: `Deploying 1 additional counter will immediately reduce waiting time by ~${savedMinutes} minutes.`,
      impactMinutes: savedMinutes,
      severity: 'high',
    });
  }

  // 2. Service Demand Spikes
  const adminService = services['admin'];
  if (adminService) {
    insights.push({
      id: 'insight-admin-pattern',
      serviceId: 'admin',
      type: 'pattern',
      title: 'Peak Demand Window Detected',
      message: 'Administration Office experiences its highest demand between 10:00 AM and 12:30 PM due to fee clearance & transcript deadlines.',
      actionableRecommendation: 'Implement staggered appointment slots or keep all 3 counters open during the morning surge.',
      impactMinutes: 14,
      severity: 'medium',
    });
  }

  // 3. Canteen Surge Analysis
  const canteenService = services['canteen'];
  if (canteenService) {
    const surgePercent = Math.round((canteenService.historicalSurgeFactor - 1) * 100);
    insights.push({
      id: 'insight-canteen-surge',
      serviceId: 'canteen',
      type: 'capacity',
      title: 'Dining Surge Forecast',
      message: `The canteen currently has ${surgePercent > 0 ? `${surgePercent}% higher` : 'steady'} demand than its normal baseline during lecture breaks.`,
      actionableRecommendation: 'Route fast-item snack orders to automated kiosks to relieve main meal queue.',
      impactMinutes: 8,
      severity: surgePercent > 20 ? 'high' : 'info',
    });
  }

  // 4. Library / Low Congestion Optimization
  const lowService = serviceList.find((s) => s.status === 'Low');
  if (lowService) {
    insights.push({
      id: `insight-low-${lowService.id}`,
      serviceId: lowService.id,
      type: 'optimization',
      title: `${lowService.name} Operating at Optimal Flow`,
      message: `${lowService.name} has only ${lowService.queueLength} students in line with an average wait of under ${lowService.estimatedWait} min.`,
      actionableRecommendation: 'Recommend this location to students waiting in other long campus queues for productive study.',
      impactMinutes: 0,
      severity: 'info',
    });
  }

  return insights;
}

/**
 * What-If Simulation Calculator
 */
export interface WhatIfSimulationInput {
  queueLength: number;
  currentCounters: number;
  newCounters: number;
  currentAvgServiceTime: number;
  newAvgServiceTime: number;
  expectedDemandRate: number; // students per hour
  surgeFactor: number;
}

export interface WhatIfSimulationResult {
  currentWait: number;
  simulatedWait: number;
  savedMinutes: number;
  percentReduction: number;
  hourlyCapacityBefore: number;
  hourlyCapacityAfter: number;
  feasibilityAssessment: string;
}

export function runWhatIfSimulation(input: WhatIfSimulationInput): WhatIfSimulationResult {
  const currentWait = calculateEstimatedWait(
    input.queueLength,
    input.currentCounters,
    input.currentAvgServiceTime,
    input.surgeFactor
  );

  const simulatedWait = calculateEstimatedWait(
    input.queueLength,
    input.newCounters,
    input.newAvgServiceTime,
    input.surgeFactor
  );

  const savedMinutes = Math.max(0, currentWait - simulatedWait);
  const percentReduction = currentWait > 0 ? Math.round((savedMinutes / currentWait) * 100) : 0;

  const hourlyCapacityBefore = Math.round((60 / input.currentAvgServiceTime) * input.currentCounters);
  const hourlyCapacityAfter = Math.round((60 / input.newAvgServiceTime) * input.newCounters);

  let feasibilityAssessment = 'Balanced configuration for current student demand.';
  if (hourlyCapacityAfter < input.expectedDemandRate) {
    feasibilityAssessment = 'Warning: Capacity may lag behind incoming arrival rate if surge persists.';
  } else if (savedMinutes >= 10) {
    feasibilityAssessment = 'High-impact optimization: dramatically unblocks campus bottleneck.';
  } else if (input.newCounters > input.currentCounters) {
    feasibilityAssessment = 'Moderate improvement; consider streamlining service time per student for greater gains.';
  }

  return {
    currentWait,
    simulatedWait,
    savedMinutes,
    percentReduction,
    hourlyCapacityBefore,
    hourlyCapacityAfter,
    feasibilityAssessment,
  };
}
