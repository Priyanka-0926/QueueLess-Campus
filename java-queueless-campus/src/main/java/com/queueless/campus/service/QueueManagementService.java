package com.queueless.campus.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.queueless.campus.model.CampusService;
import com.queueless.campus.model.DeskState;
import com.queueless.campus.model.Enums.*;
import com.queueless.campus.model.Models.*;
import com.queueless.campus.model.QueueTicket;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class QueueManagementService {
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("h:mm a");
    private static final String STUDENT_NAME = "Maya Chen";
    private static final String STUDENT_ID = "CS-2024-8831";

    private final AiPredictionEngine predictionEngine;
    private final ObjectMapper objectMapper;
    private final Path storagePath;
    private final Random random = new Random();

    private final Map<String, CampusService> services = new LinkedHashMap<>();
    private final List<QueueTicket> myTickets = new ArrayList<>();
    private final List<NotificationItem> notifications = new ArrayList<>();
    private final Map<String, Set<String>> notifiedMilestones = new ConcurrentHashMap<>();
    private final List<CanteenLane> baseCanteenLanes = CampusDataSeed.createBaseCanteenLanes();
    private final List<ProductivitySuggestion> productivitySuggestions = CampusDataSeed.createProductivitySuggestions();
    private final List<BottleneckMetric> bottlenecks = CampusDataSeed.createBottleneckMetrics();

    private CanteenLaneType selectedCanteenLane = CanteenLaneType.HOT_MEAL;
    private NotificationPreferences notificationPrefs = new NotificationPreferences(true, false);

    public static class PersistedData {
        public Map<String, CampusService> services;
        public List<QueueTicket> myTickets;
        public List<NotificationItem> notifications;
        public CanteenLaneType selectedCanteenLane;
        public NotificationPreferences notificationPrefs;
    }

    public QueueManagementService(
            AiPredictionEngine predictionEngine,
            ObjectMapper objectMapper,
            @Value("${queueless.storage.path:data/queueless-state.json}") String storageFile
    ) {
        this.predictionEngine = predictionEngine;
        this.objectMapper = objectMapper;
        this.storagePath = Path.of(storageFile);
    }

    @PostConstruct
    public synchronized void init() {
        if (!loadFromDisk()) {
            services.clear();
            services.putAll(CampusDataSeed.createInitialServices());
            services.values().forEach(this::recomputeServiceMetrics);
            notifications.add(new NotificationItem(
                    "notif-admin-alert",
                    "High Demand: Administration Office",
                    "Estimated wait is currently ~34 min. Recommended visit window: 1:00 PM – 2:30 PM.",
                    "5 min ago",
                    false,
                    "alert",
                    null,
                    "admin"
            ));
            saveToDisk();
        }
    }

    public synchronized CampusStateResponse getState() {
        QueueTicket active = findActiveTicket();
        List<CanteenLane> lanes = computeLiveCanteenLanes();
        List<AIInsight> insights = predictionEngine.generateCampusInsights(services);
        return new CampusStateResponse(
                services,
                lanes,
                selectedCanteenLane,
                new ArrayList<>(myTickets),
                active,
                new ArrayList<>(notifications),
                notificationPrefs,
                insights,
                productivitySuggestions,
                bottlenecks
        );
    }

    public synchronized Optional<QueueTicket> findTicketById(String ticketId) {
        return myTickets.stream().filter(t -> t.getId().equals(ticketId)).findFirst();
    }

    public synchronized QueueTicket joinQueue(String serviceId, String label, String laneKey) {
        CampusService service = requireService(serviceId);
        ServiceId sid = ServiceId.fromId(serviceId);
        int seq = service.getQueueLength() + 1;
        String ticketNumber = String.format("%s-%03d", sid.getPrefix(), seq);

        int effectiveCounters = Math.max(1, countOpenDesks(service));
        int waitMinutes = predictionEngine.calculateEstimatedWait(
                seq, effectiveCounters, service.getAverageServiceTime(), service.getHistoricalSurgeFactor()
        );

        CanteenLaneType laneType = null;
        if ("canteen".equals(serviceId)) {
            laneType = CanteenLaneType.fromKey(laneKey);
            selectedCanteenLane = laneType;
            if (label == null || label.isBlank()) {
                label = laneType.getDisplayLabel();
            }
        }

        String displayName = (label != null && !label.isBlank())
                ? service.getName() + " — " + label
                : service.getName();

        QueueTicket ticket = new QueueTicket();
        ticket.setId("ticket-" + System.currentTimeMillis());
        ticket.setTicketNumber(ticketNumber);
        ticket.setServiceId(serviceId);
        ticket.setServiceName(displayName);
        ticket.setServiceLocation(service.getLocation());
        ticket.setStudentName(STUDENT_NAME);
        ticket.setStudentId(STUDENT_ID);
        ticket.setInitialPosition(seq);
        ticket.setCurrentPosition(seq);
        ticket.setJoinTime(LocalTime.now().format(TIME_FMT));
        ticket.setIssuedAt(Instant.now().toString());
        ticket.setEstimatedTurnTime(LocalTime.now().plusMinutes(waitMinutes).format(TIME_FMT));
        ticket.setEstimatedWait(waitMinutes);
        ticket.setStatus(seq <= 2 ? TicketStatus.ALMOST_UP : TicketStatus.WAITING);
        ticket.setLaneType(laneType);

        service.setQueueLength(service.getQueueLength() + 1);
        recomputeServiceMetrics(service);

        myTickets.removeIf(t -> t.getServiceId().equals(serviceId));
        myTickets.add(0, ticket);

        addNotification(
                "Ticket Issued: " + ticketNumber,
                displayName + " · Position #" + seq + " · Estimated wait ~" + waitMinutes + " min.",
                "info", ticket.getId(), serviceId
        );
        saveToDisk();
        return ticket;
    }

    public synchronized boolean leaveQueue(String ticketId) {
        Optional<QueueTicket> match = findTicketById(ticketId);
        if (match.isEmpty()) {
            return false;
        }
        QueueTicket ticket = match.get();
        CampusService service = services.get(ticket.getServiceId());
        if (service != null) {
            service.setQueueLength(Math.max(0, service.getQueueLength() - 1));
            recomputeServiceMetrics(service);
        }
        myTickets.removeIf(t -> t.getId().equals(ticketId));
        notifiedMilestones.remove(ticketId);
        addNotification(
                "Ticket Cancelled: " + ticket.getTicketNumber(),
                "You have left the queue for " + ticket.getServiceName() + ".",
                "info", null, ticket.getServiceId()
        );
        saveToDisk();
        return true;
    }

    public synchronized void advanceQueue(String serviceId, Integer deskNumber, boolean isNoShow) {
        CampusService service = requireService(serviceId);
        List<DeskState> openDesks = service.getDesks().stream()
                .filter(d -> "active".equalsIgnoreCase(d.getStatus()))
                .toList();
        if (openDesks.isEmpty()) {
            return;
        }
        if (service.getQueueLength() <= 0 && !isNoShow) {
            return;
        }

        DeskState chosen = deskNumber != null
                ? service.getDesks().stream().filter(d -> d.getDeskNumber() == deskNumber).findFirst().orElse(openDesks.get(0))
                : openDesks.get(random.nextInt(openDesks.size()));

        service.setQueueLength(Math.max(0, service.getQueueLength() - 1));
        if (isNoShow) {
            service.setNoShowCount(service.getNoShowCount() + 1);
        } else {
            service.setTotalServedToday(service.getTotalServedToday() + 1);
        }

        String nextCode = incrementTicketCode(service.getCurrentServedTicket());
        service.setCurrentServedTicket(nextCode);
        chosen.setServingTicket(nextCode);
        recomputeServiceMetrics(service);

        int effectiveCounters = Math.max(1, openDesks.size());
        for (QueueTicket ticket : myTickets) {
            if (!ticket.getServiceId().equals(serviceId)
                    || ticket.getStatus() == TicketStatus.CALLED
                    || ticket.getStatus() == TicketStatus.COMPLETED
                    || ticket.getStatus() == TicketStatus.CANCELLED) {
                continue;
            }
            int nextPos = Math.max(0, ticket.getCurrentPosition() - 1);
            int nextWait = predictionEngine.calculateEstimatedWait(
                    nextPos, effectiveCounters, service.getAverageServiceTime(), service.getHistoricalSurgeFactor()
            );
            ticket.setCurrentPosition(nextPos);
            ticket.setEstimatedWait(nextWait);
            ticket.setEstimatedTurnTime(LocalTime.now().plusMinutes(nextWait).format(TIME_FMT));

            if (nextPos == 0) {
                ticket.setStatus(TicketStatus.CALLED);
                ticket.setCounterAssigned(chosen.getDeskNumber());
            } else if (nextPos == 1) {
                ticket.setStatus(TicketStatus.ALMOST_UP);
                ticket.setCounterAssigned(chosen.getDeskNumber());
            } else if (nextPos <= 2) {
                ticket.setStatus(TicketStatus.ALMOST_UP);
            }

            emitMilestoneIfNeeded(ticket, service, nextPos, nextWait, chosen.getDeskNumber());
        }

        if (isNoShow) {
            addNotification(
                    "No-show recorded · Counter " + chosen.getDeskNumber(),
                    "Skipped missed ticket at " + service.getShortName() + " and advanced to " + nextCode + ".",
                    "info", null, serviceId
            );
        }
        saveToDisk();
    }

    public synchronized void pauseCounter(String serviceId, int deskNumber, String reasonLabel) {
        CampusService service = requireService(serviceId);
        PauseReason reason = PauseReason.fromLabel(reasonLabel);
        for (DeskState desk : service.getDesks()) {
            if (desk.getDeskNumber() == deskNumber) {
                desk.setStatus("paused");
                desk.setPauseReason(reason.getLabel());
                desk.setPausedAt(LocalTime.now().format(TIME_FMT));
                break;
            }
        }
        recomputeServiceMetrics(service);
        syncTicketsWithService(service);
        addNotification(
                "Counter " + deskNumber + " Paused: " + service.getShortName(),
                "Reason: " + reason.getLabel() + ". Wait times recalculated (~" + service.getEstimatedWait() + " min est.).",
                "alert", null, serviceId
        );
        saveToDisk();
    }

    public synchronized void resumeCounter(String serviceId, int deskNumber) {
        CampusService service = requireService(serviceId);
        for (DeskState desk : service.getDesks()) {
            if (desk.getDeskNumber() == deskNumber) {
                desk.setStatus("active");
                desk.setPauseReason(null);
                desk.setPausedAt(null);
                break;
            }
        }
        recomputeServiceMetrics(service);
        syncTicketsWithService(service);
        addNotification(
                "Counter " + deskNumber + " Reopened: " + service.getShortName(),
                "Wait time recalculated to ~" + service.getEstimatedWait() + " min.",
                "info", null, serviceId
        );
        saveToDisk();
    }

    public synchronized void updateServiceCapacity(String serviceId, int newCounters, Double avgServiceTime) {
        CampusService service = requireService(serviceId);
        int safeCount = Math.max(1, newCounters);
        syncDesksWithCount(service, safeCount);
        service.setActiveCounters(safeCount);
        if (avgServiceTime != null && avgServiceTime > 0) {
            service.setAverageServiceTime(avgServiceTime);
        }
        recomputeServiceMetrics(service);
        syncTicketsWithService(service);
        addNotification(
                "Service Capacity Updated",
                service.getName() + " is now operating with " + safeCount + " counters.",
                "optimization", null, serviceId
        );
        saveToDisk();
    }

    public synchronized NotificationPreferences updatePreferences(NotificationPreferences updated) {
        this.notificationPrefs = updated;
        saveToDisk();
        return this.notificationPrefs;
    }

    public synchronized CanteenLaneType updateSelectedCanteenLane(String laneKey) {
        this.selectedCanteenLane = CanteenLaneType.fromKey(laneKey);
        saveToDisk();
        return this.selectedCanteenLane;
    }

    public synchronized void markAllNotificationsRead() {
        List<NotificationItem> updated = new ArrayList<>();
        for (NotificationItem n : notifications) {
            updated.add(new NotificationItem(
                    n.id(), n.title(), n.message(), n.timestamp(), true, n.type(), n.ticketId(), n.serviceId()
            ));
        }
        notifications.clear();
        notifications.addAll(updated);
        saveToDisk();
    }

    public synchronized void clearNotifications() {
        notifications.clear();
        saveToDisk();
    }

    public synchronized WhatIfResult calculateCapacityPlan(WhatIfRequest req) {
        CampusService service = requireService(req.serviceId());
        int currentOpen = Math.max(1, countOpenDesks(service));
        return predictionEngine.runCapacityPlan(
                service.getQueueLength(),
                currentOpen,
                Math.max(1, req.newCounters()),
                service.getAverageServiceTime(),
                Math.max(0.5, req.newAvgServiceTime()),
                Math.max(1, req.expectedDemandRate()),
                service.getHistoricalSurgeFactor()
        );
    }

    public List<BottleneckMetric> getBottlenecks() {
        return bottlenecks;
    }

    @Scheduled(fixedDelayString = "${queueless.scheduler.interval-ms:10000}")
    public synchronized void backgroundQueueTick() {
        if (services.isEmpty()) return;
        QueueTicket active = findActiveTicket();
        List<String> keys = new ArrayList<>(services.keySet());
        String targetId = (active != null && random.nextDouble() > 0.45)
                ? active.getServiceId()
                : keys.get(random.nextInt(keys.size()));

        if (random.nextDouble() > 0.30) {
            advanceQueue(targetId, null, false);
        } else {
            CampusService target = services.get(targetId);
            if (target != null && target.getQueueLength() < 45) {
                target.setQueueLength(target.getQueueLength() + 1);
                recomputeServiceMetrics(target);
                saveToDisk();
            }
        }
    }

    private List<CanteenLane> computeLiveCanteenLanes() {
        CampusService canteen = services.get("canteen");
        if (canteen == null) return baseCanteenLanes;

        int baseQueueSum = baseCanteenLanes.stream().mapToInt(CanteenLane::queueLength).sum();
        int baseCounterSum = baseCanteenLanes.stream().mapToInt(CanteenLane::activeCounters).sum();
        List<DeskState> pausedDesks = canteen.getDesks().stream()
                .filter(d -> "paused".equalsIgnoreCase(d.getStatus()))
                .toList();
        int liveOpen = countOpenDesks(canteen);
        int bonus = Math.max(0, liveOpen - baseCounterSum);

        Map<CanteenLaneType, Integer> pausedMap = new EnumMap<>(CanteenLaneType.class);
        pausedMap.put(CanteenLaneType.EXPRESS, 0);
        pausedMap.put(CanteenLaneType.HOT_MEAL, 0);
        pausedMap.put(CanteenLaneType.BEVERAGE, 0);

        CanteenLaneType[] order = {CanteenLaneType.HOT_MEAL, CanteenLaneType.BEVERAGE, CanteenLaneType.EXPRESS};
        int remaining = pausedDesks.size();
        int idx = 0;
        while (remaining > 0 && idx < 12) {
            CanteenLaneType type = order[idx % order.length];
            CanteenLane baseLane = baseCanteenLanes.stream().filter(l -> l.type() == type).findFirst().orElse(null);
            if (baseLane != null && pausedMap.get(type) < baseLane.activeCounters()) {
                pausedMap.put(type, pausedMap.get(type) + 1);
                remaining--;
            }
            idx++;
        }

        List<String> allReasons = pausedDesks.stream()
                .map(DeskState::getPauseReason)
                .filter(Objects::nonNull)
                .distinct()
                .collect(Collectors.toList());

        List<CanteenLane> result = new ArrayList<>();
        for (CanteenLane lane : baseCanteenLanes) {
            double share = baseQueueSum > 0 ? (double) lane.queueLength() / baseQueueSum : (1.0 / 3.0);
            int liveQueue = Math.max(0, (int) Math.round(canteen.getQueueLength() * share));
            int lanePaused = pausedMap.getOrDefault(lane.type(), 0);
            int laneBonus = lane.type() == CanteenLaneType.HOT_MEAL ? bonus : 0;
            int effectiveCounters = Math.max(0, lane.activeCounters() + laneBonus - lanePaused);

            int wait = effectiveCounters == 0
                    ? Math.max(10, predictionEngine.calculateEstimatedWait(
                            liveQueue, 1, lane.averageServiceTime(), Math.max(1.5, canteen.getHistoricalSurgeFactor())))
                    : predictionEngine.calculateEstimatedWait(
                            liveQueue, effectiveCounters, lane.averageServiceTime(), canteen.getHistoricalSurgeFactor());

            CongestionStatus status = (effectiveCounters == 0 && liveQueue > 0)
                    ? CongestionStatus.VERY_BUSY
                    : predictionEngine.determineCongestionStatus(wait, liveQueue);

            result.add(new CanteenLane(
                    lane.id(), lane.name(), lane.type(), lane.description(),
                    liveQueue, effectiveCounters, lane.averageServiceTime(), wait, status,
                    lanePaused, lanePaused > 0 ? allReasons : List.of()
            ));
        }
        return result;
    }

    private void recomputeServiceMetrics(CampusService service) {
        syncDesksWithCount(service, service.getActiveCounters());
        int openCount = countOpenDesks(service);
        List<DeskState> pausedDesks = service.getDesks().stream()
                .filter(d -> "paused".equalsIgnoreCase(d.getStatus()))
                .toList();

        int estimatedWait;
        String explanation;
        if (openCount == 0) {
            estimatedWait = service.getQueueLength() > 0
                    ? Math.max(service.getEstimatedWait(), predictionEngine.calculateEstimatedWait(
                            service.getQueueLength(), 1, service.getAverageServiceTime(),
                            Math.max(1.5, service.getHistoricalSurgeFactor())))
                    : 0;
            String reasons = pausedDesks.stream().map(DeskState::getPauseReason).filter(Objects::nonNull)
                    .distinct().collect(Collectors.joining(", "));
            explanation = "All counters are temporarily paused"
                    + (reasons.isEmpty() ? "" : " (" + reasons + ")")
                    + ". Wait times will resume once a desk reopens.";
        } else {
            estimatedWait = predictionEngine.calculateEstimatedWait(
                    service.getQueueLength(), openCount, service.getAverageServiceTime(), service.getHistoricalSurgeFactor()
            );
            String base = predictionEngine.generateWaitExplanation(
                    service.getName(), service.getQueueLength(), service.getHistoricalSurgeFactor(), openCount, estimatedWait
            );
            if (!pausedDesks.isEmpty()) {
                String reasons = pausedDesks.stream().map(DeskState::getPauseReason).filter(Objects::nonNull)
                        .distinct().collect(Collectors.joining(", "));
                explanation = pausedDesks.size() + (pausedDesks.size() == 1 ? " counter is" : " counters are")
                        + " paused" + (reasons.isEmpty() ? "" : " (" + reasons + ")") + ". " + base;
            } else {
                explanation = base;
            }
        }

        CongestionStatus status = (openCount == 0 && service.getQueueLength() > 0)
                ? CongestionStatus.VERY_BUSY
                : predictionEngine.determineCongestionStatus(estimatedWait, service.getQueueLength());
        ConfidenceLevel confidence = predictionEngine.evaluateConfidence(
                service.getQueueLength(), Math.max(1, openCount), service.getHistoricalSurgeFactor()
        );

        service.setEstimatedWait(estimatedWait);
        service.setStatus(status);
        service.setConfidence(confidence);
        service.setAiExplanation(explanation);
    }

    private void syncTicketsWithService(CampusService service) {
        int openCount = countOpenDesks(service);
        int effective = Math.max(1, openCount);
        double surge = openCount == 0 ? Math.max(1.5, service.getHistoricalSurgeFactor()) : service.getHistoricalSurgeFactor();

        for (QueueTicket ticket : myTickets) {
            if (!ticket.getServiceId().equals(service.getId())
                    || ticket.getStatus() == TicketStatus.CALLED
                    || ticket.getStatus() == TicketStatus.COMPLETED
                    || ticket.getStatus() == TicketStatus.CANCELLED) {
                continue;
            }
            int wait = predictionEngine.calculateEstimatedWait(
                    ticket.getCurrentPosition(), effective, service.getAverageServiceTime(), surge
            );
            ticket.setEstimatedWait(wait);
            ticket.setEstimatedTurnTime(LocalTime.now().plusMinutes(wait).format(TIME_FMT));
        }
    }

    private void emitMilestoneIfNeeded(
            QueueTicket ticket, CampusService service, int nextPos, int nextWait, int deskNumber
    ) {
        Set<String> seen = notifiedMilestones.computeIfAbsent(ticket.getId(), k -> ConcurrentHashMap.newKeySet());
        if ((nextPos == 1 || nextPos == 0) && seen.add("1")) {
            addNotification(
                    "Your turn now: " + ticket.getTicketNumber(),
                    "Your turn now at Counter " + deskNumber + " (" + service.getLocation() + ").",
                    "turn_now", ticket.getId(), ticket.getServiceId()
            );
        } else if (nextPos == 2 && seen.add("2")) {
            addNotification(
                    "Almost up: " + ticket.getTicketNumber(),
                    "You're #2 in line (~" + nextWait + " min remaining). Please head toward " + service.getLocation() + ".",
                    "turn_approach", ticket.getId(), ticket.getServiceId()
            );
        } else if (nextPos == 5 && notificationPrefs.notifyFiveMinBefore() && seen.add("5")) {
            addNotification(
                    "Heads up: " + ticket.getTicketNumber(),
                    "5 people ahead (~" + nextWait + " min wait). Get ready to head to " + service.getName() + ".",
                    "turn_approach", ticket.getId(), ticket.getServiceId()
            );
        }
    }

    private void syncDesksWithCount(CampusService service, int targetCount) {
        List<DeskState> desks = service.getDesks();
        int safe = Math.max(1, targetCount);
        while (desks.size() > safe) {
            desks.remove(desks.size() - 1);
        }
        while (desks.size() < safe) {
            String nextCode = incrementTicketCode(service.getCurrentServedTicket());
            desks.add(new DeskState(desks.size() + 1, "active", nextCode, null, null));
        }
    }

    private int countOpenDesks(CampusService service) {
        return (int) service.getDesks().stream()
                .filter(d -> "active".equalsIgnoreCase(d.getStatus()))
                .count();
    }

    private String incrementTicketCode(String current) {
        String[] parts = (current == null ? "Q-040" : current).split("-");
        String prefix = parts[0];
        int num = 40;
        if (parts.length > 1) {
            try {
                num = Integer.parseInt(parts[1]);
            } catch (NumberFormatException ignored) {
                num = 40;
            }
        }
        return String.format("%s-%03d", prefix, num + 1);
    }

    private QueueTicket findActiveTicket() {
        return myTickets.stream()
                .filter(t -> t.getStatus() == TicketStatus.WAITING
                        || t.getStatus() == TicketStatus.ALMOST_UP
                        || t.getStatus() == TicketStatus.CALLED)
                .findFirst()
                .orElse(null);
    }

    private CampusService requireService(String serviceId) {
        CampusService s = services.get(serviceId);
        if (s == null) {
            throw new IllegalArgumentException("Unknown service: " + serviceId);
        }
        return s;
    }

    private void addNotification(String title, String message, String type, String ticketId, String serviceId) {
        notifications.add(0, new NotificationItem(
                "notif-" + System.currentTimeMillis() + "-" + random.nextInt(1000),
                title, message, "Just now", false, type, ticketId, serviceId
        ));
        if (notifications.size() > 40) {
            notifications.remove(notifications.size() - 1);
        }
    }

    private boolean loadFromDisk() {
        if (!Files.exists(storagePath)) {
            return false;
        }
        try {
            PersistedData data = objectMapper.readValue(storagePath.toFile(), PersistedData.class);
            if (data == null || data.services == null || data.services.isEmpty()) {
                return false;
            }
            services.clear();
            services.putAll(data.services);
            myTickets.clear();
            if (data.myTickets != null) myTickets.addAll(data.myTickets);
            notifications.clear();
            if (data.notifications != null) notifications.addAll(data.notifications);
            if (data.selectedCanteenLane != null) selectedCanteenLane = data.selectedCanteenLane;
            if (data.notificationPrefs != null) notificationPrefs = data.notificationPrefs;
            services.values().forEach(this::recomputeServiceMetrics);
            return true;
        } catch (IOException e) {
            return false;
        }
    }

    private void saveToDisk() {
        try {
            if (storagePath.getParent() != null) {
                Files.createDirectories(storagePath.getParent());
            }
            PersistedData data = new PersistedData();
            data.services = services;
            data.myTickets = myTickets;
            data.notifications = notifications;
            data.selectedCanteenLane = selectedCanteenLane;
            data.notificationPrefs = notificationPrefs;
            objectMapper.writerWithDefaultPrettyPrinter().writeValue(storagePath.toFile(), data);
        } catch (IOException ignored) {
            // Keep running smoothly in memory if filesystem is read-only
        }
    }
}
