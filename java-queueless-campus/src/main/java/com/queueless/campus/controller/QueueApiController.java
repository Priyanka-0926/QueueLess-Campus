package com.queueless.campus.controller;

import com.queueless.campus.model.Enums.CanteenLaneType;
import com.queueless.campus.model.Models.*;
import com.queueless.campus.model.QueueTicket;
import com.queueless.campus.service.QrCodeService;
import com.queueless.campus.service.QueueManagementService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class QueueApiController {

    private final QueueManagementService queueService;
    private final QrCodeService qrCodeService;

    public QueueApiController(QueueManagementService queueService, QrCodeService qrCodeService) {
        this.queueService = queueService;
        this.qrCodeService = qrCodeService;
    }

    @GetMapping("/state")
    public CampusStateResponse getState() {
        return queueService.getState();
    }

    @PostMapping("/tickets")
    public QueueTicket joinQueue(@RequestBody JoinQueueRequest request) {
        return queueService.joinQueue(request.serviceId(), request.label(), request.laneType());
    }

    @DeleteMapping("/tickets/{ticketId}")
    public ResponseEntity<Map<String, Boolean>> leaveQueue(@PathVariable String ticketId) {
        boolean removed = queueService.leaveQueue(ticketId);
        return removed
                ? ResponseEntity.ok(Map.of("removed", true))
                : ResponseEntity.notFound().build();
    }

    @GetMapping(value = "/tickets/{ticketId}/qr.svg", produces = "image/svg+xml")
    public ResponseEntity<String> getTicketQrSvg(@PathVariable String ticketId) {
        return queueService.findTicketById(ticketId)
                .map(ticket -> ResponseEntity.ok()
                        .contentType(MediaType.valueOf("image/svg+xml"))
                        .body(qrCodeService.generateTicketQrSvg(ticket)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping("/preferences")
    public NotificationPreferences updatePreferences(@RequestBody NotificationPreferences prefs) {
        return queueService.updatePreferences(prefs);
    }

    @PutMapping("/canteen/lane")
    public Map<String, CanteenLaneType> updateCanteenLane(@RequestBody LanePreferenceRequest req) {
        CanteenLaneType updated = queueService.updateSelectedCanteenLane(req.laneType());
        return Map.of("selectedCanteenLane", updated);
    }

    @PostMapping("/notifications/read-all")
    public Map<String, Boolean> markAllRead() {
        queueService.markAllNotificationsRead();
        return Map.of("ok", true);
    }

    @DeleteMapping("/notifications")
    public Map<String, Boolean> clearNotifications() {
        queueService.clearNotifications();
        return Map.of("ok", true);
    }

    @PostMapping("/admin/services/{serviceId}/advance")
    public CampusStateResponse advanceQueue(
            @PathVariable String serviceId,
            @RequestBody(required = false) AdvanceRequest request
    ) {
        Integer deskNumber = request != null ? request.deskNumber() : null;
        queueService.advanceQueue(serviceId, deskNumber, false);
        return queueService.getState();
    }

    @PostMapping("/admin/services/{serviceId}/desks/{deskNumber}/no-show")
    public CampusStateResponse markNoShow(
            @PathVariable String serviceId,
            @PathVariable int deskNumber
    ) {
        queueService.advanceQueue(serviceId, deskNumber, true);
        return queueService.getState();
    }

    @PostMapping("/admin/services/{serviceId}/desks/{deskNumber}/pause")
    public CampusStateResponse pauseCounter(
            @PathVariable String serviceId,
            @PathVariable int deskNumber,
            @RequestBody(required = false) PauseRequest request
    ) {
        String reason = request != null ? request.reason() : "Break";
        queueService.pauseCounter(serviceId, deskNumber, reason);
        return queueService.getState();
    }

    @PostMapping("/admin/services/{serviceId}/desks/{deskNumber}/resume")
    public CampusStateResponse resumeCounter(
            @PathVariable String serviceId,
            @PathVariable int deskNumber
    ) {
        queueService.resumeCounter(serviceId, deskNumber);
        return queueService.getState();
    }

    @PutMapping("/admin/services/{serviceId}/capacity")
    public CampusStateResponse updateCapacity(
            @PathVariable String serviceId,
            @RequestBody CapacityRequest request
    ) {
        queueService.updateServiceCapacity(serviceId, request.activeCounters(), request.averageServiceTime());
        return queueService.getState();
    }

    @PostMapping("/admin/capacity-plan")
    public WhatIfResult calculateCapacityPlan(@RequestBody WhatIfRequest request) {
        return queueService.calculateCapacityPlan(request);
    }

    @GetMapping("/analytics/bottlenecks")
    public List<BottleneckMetric> getBottlenecks() {
        return queueService.getBottlenecks();
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
    }
}
