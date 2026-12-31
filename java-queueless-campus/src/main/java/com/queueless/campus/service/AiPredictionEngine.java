package com.queueless.campus.service;

import com.queueless.campus.model.CampusService;
import com.queueless.campus.model.Enums.ConfidenceLevel;
import com.queueless.campus.model.Enums.CongestionStatus;
import com.queueless.campus.model.Models.AIInsight;
import com.queueless.campus.model.Models.WhatIfResult;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

@Component
public class AiPredictionEngine {

    public int calculateEstimatedWait(int queueLength, int activeCounters, double avgServiceTime, double surgeFactor) {
        if (queueLength <= 0) {
            return 0;
        }
        int safeCounters = Math.max(1, activeCounters);
        double baseWait = (queueLength * avgServiceTime) / safeCounters;
        int adjusted = (int) Math.round(baseWait * surgeFactor);
        return Math.max(1, adjusted);
    }

    public CongestionStatus determineCongestionStatus(int estimatedWait, int queueLength) {
        if (estimatedWait <= 6 && queueLength <= 5) {
            return CongestionStatus.LOW;
        }
        if (estimatedWait <= 15 && queueLength <= 15) {
            return CongestionStatus.MODERATE;
        }
        if (estimatedWait <= 25 && queueLength <= 30) {
            return CongestionStatus.BUSY;
        }
        return CongestionStatus.VERY_BUSY;
    }

    public ConfidenceLevel evaluateConfidence(int queueLength, int activeCounters, double surgeFactor) {
        if (activeCounters >= 3 && surgeFactor <= 1.15) {
            return ConfidenceLevel.HIGH;
        }
        if (activeCounters >= 2 && queueLength < 35) {
            return ConfidenceLevel.MEDIUM;
        }
        return ConfidenceLevel.LOW;
    }

    public String generateWaitExplanation(
            String serviceName,
            int queueLength,
            double surgeFactor,
            int activeCounters,
            int waitTime
    ) {
        if (surgeFactor > 1.25) {
            int percentAbove = (int) Math.round((surgeFactor - 1.0) * 100.0);
            return "Wait time increased because demand at " + serviceName
                    + " is currently " + percentAbove + "% above standard baseline.";
        }
        if (activeCounters == 1 && queueLength > 8) {
            return "Single active counter creates an operational bottleneck; wait time scales linearly with "
                    + queueLength + " students.";
        }
        if (waitTime <= 5) {
            return "Minimal waiting time: " + activeCounters + " service stations running with swift throughput.";
        }
        return "Calculated from " + queueLength + " people waiting across "
                + activeCounters + " counters at " + waitTime + " min expected completion.";
    }

    public List<AIInsight> generateCampusInsights(Map<String, CampusService> services) {
        List<AIInsight> insights = new ArrayList<>();
        Collection<CampusService> serviceList = services.values();

        CampusService critical = serviceList.stream()
                .filter(s -> s.getStatus() == CongestionStatus.VERY_BUSY || s.getEstimatedWait() > 25)
                .findFirst()
                .orElse(null);

        if (critical != null) {
            int openCounters = (int) Math.max(1, critical.getDesks().stream()
                    .filter(d -> "active".equalsIgnoreCase(d.getStatus())).count());
            int potentialWait = calculateEstimatedWait(
                    critical.getQueueLength(),
                    openCounters + 1,
                    critical.getAverageServiceTime(),
                    critical.getHistoricalSurgeFactor()
            );
            int saved = Math.max(1, critical.getEstimatedWait() - potentialWait);
            insights.add(new AIInsight(
                    "insight-bottleneck-" + critical.getId(),
                    critical.getId(),
                    "bottleneck",
                    critical.getName() + " Experiencing High Congestion",
                    critical.getName() + " currently has " + critical.getQueueLength()
                            + " students waiting with an estimated wait of " + critical.getEstimatedWait() + " minutes.",
                    "Deploying 1 additional counter will immediately reduce waiting time by ~" + saved + " minutes.",
                    saved,
                    "high"
            ));
        }

        if (services.containsKey("admin")) {
            insights.add(new AIInsight(
                    "insight-admin-pattern",
                    "admin",
                    "pattern",
                    "Peak Demand Window Detected",
                    "Administration Office experiences highest demand between 10:00 AM and 12:30 PM due to fee clearance and transcript deadlines.",
                    "Keep all 3 counters open during the morning surge or stagger appointment windows.",
                    14,
                    "medium"
            ));
        }

        CampusService canteen = services.get("canteen");
        if (canteen != null) {
            int surgePct = (int) Math.round((canteen.getHistoricalSurgeFactor() - 1.0) * 100.0);
            insights.add(new AIInsight(
                    "insight-canteen-surge",
                    "canteen",
                    "capacity",
                    "Dining Surge Forecast",
                    "The canteen currently has " + (surgePct > 0 ? surgePct + "% higher" : "steady")
                            + " demand than its normal baseline during lecture breaks.",
                    "Route fast-item snack orders to Express Grab & Go counters to relieve main hot-meal queues.",
                    8,
                    surgePct > 20 ? "high" : "info"
            ));
        }

        CampusService low = serviceList.stream()
                .filter(s -> s.getStatus() == CongestionStatus.LOW)
                .findFirst()
                .orElse(null);

        if (low != null) {
            insights.add(new AIInsight(
                    "insight-low-" + low.getId(),
                    low.getId(),
                    "optimization",
                    low.getName() + " Operating at Optimal Flow",
                    low.getName() + " has only " + low.getQueueLength()
                            + " students waiting with an average wait under " + low.getEstimatedWait() + " min.",
                    "Recommend this location to students waiting in longer campus queues for productive study.",
                    0,
                    "info"
            ));
        }

        return insights;
    }

    public WhatIfResult runCapacityPlan(
            int queueLength,
            int currentCounters,
            int newCounters,
            double currentAvgServiceTime,
            double newAvgServiceTime,
            int expectedDemandRate,
            double surgeFactor
    ) {
        int currentWait = calculateEstimatedWait(queueLength, currentCounters, currentAvgServiceTime, surgeFactor);
        int simulatedWait = calculateEstimatedWait(queueLength, newCounters, newAvgServiceTime, surgeFactor);
        int savedMinutes = Math.max(0, currentWait - simulatedWait);
        int percentReduction = currentWait > 0 ? (int) Math.round((savedMinutes * 100.0) / currentWait) : 0;

        int hourlyBefore = (int) Math.round((60.0 / Math.max(0.2, currentAvgServiceTime)) * Math.max(1, currentCounters));
        int hourlyAfter = (int) Math.round((60.0 / Math.max(0.2, newAvgServiceTime)) * Math.max(1, newCounters));

        String assessment = "Balanced configuration for current student demand.";
        if (hourlyAfter < expectedDemandRate) {
            assessment = "Warning: Capacity may lag behind incoming arrival rate if surge persists.";
        } else if (savedMinutes >= 10) {
            assessment = "High-impact optimization: dramatically relieves campus bottleneck.";
        } else if (newCounters > currentCounters) {
            assessment = "Moderate improvement; consider streamlining service time per student for greater gains.";
        }

        return new WhatIfResult(
                currentWait,
                simulatedWait,
                savedMinutes,
                percentReduction,
                hourlyBefore,
                hourlyAfter,
                assessment
        );
    }
}
