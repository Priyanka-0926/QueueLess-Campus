package com.queueless.campus.model;

import com.queueless.campus.model.Enums.*;
import java.util.List;

public final class Models {
    private Models() {}

    public record Coordinates(int x, int y) {}

    public record BestTimeWindow(String start, String end, String reason, int avgWait) {}

    public record HourlyDemand(int hour, String label, int waitTime, int students, CongestionStatus level) {}

    public record NotificationPreferences(boolean notifyFiveMinBefore, boolean soundEnabled) {}

    public record NotificationItem(
            String id,
            String title,
            String message,
            String timestamp,
            boolean read,
            String type,
            String ticketId,
            String serviceId
    ) {}

    public record AIInsight(
            String id,
            String serviceId,
            String type,
            String title,
            String message,
            String actionableRecommendation,
            int impactMinutes,
            String severity
    ) {}

    public record BottleneckMetric(
            String serviceId,
            String serviceName,
            String peakHour,
            int maxQueueToday,
            double avgWaitToday,
            int counterDeficit,
            String bottleneckSeverity,
            String primaryCause
    ) {}

    public record ProductivitySuggestion(
            String id,
            String title,
            int minTime,
            String category,
            String description,
            String locationTag
    ) {}

    public record CanteenLane(
            String id,
            String name,
            CanteenLaneType type,
            String description,
            int queueLength,
            int activeCounters,
            double averageServiceTime,
            int estimatedWait,
            CongestionStatus status,
            int pausedCount,
            List<String> pauseReasons
    ) {}

    public record WhatIfRequest(
            String serviceId,
            int newCounters,
            double newAvgServiceTime,
            int expectedDemandRate
    ) {}

    public record WhatIfResult(
            int currentWait,
            int simulatedWait,
            int savedMinutes,
            int percentReduction,
            int hourlyCapacityBefore,
            int hourlyCapacityAfter,
            String feasibilityAssessment
    ) {}

    public record JoinQueueRequest(String serviceId, String label, String laneType) {}

    public record PauseRequest(String reason) {}

    public record CapacityRequest(int activeCounters, Double averageServiceTime) {}

    public record LanePreferenceRequest(String laneType) {}

    public record AdvanceRequest(Integer deskNumber) {}

    public record CampusStateResponse(
            java.util.Map<String, CampusService> services,
            List<CanteenLane> canteenLanes,
            CanteenLaneType selectedCanteenLane,
            List<QueueTicket> myTickets,
            QueueTicket activeTicket,
            List<NotificationItem> notifications,
            NotificationPreferences notificationPrefs,
            List<AIInsight> aiInsights,
            List<ProductivitySuggestion> productivitySuggestions,
            List<BottleneckMetric> bottlenecks
    ) {}
}
