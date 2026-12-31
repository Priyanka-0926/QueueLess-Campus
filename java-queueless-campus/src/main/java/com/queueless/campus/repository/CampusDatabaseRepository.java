package com.queueless.campus.repository;

import com.queueless.campus.model.CampusService;
import com.queueless.campus.model.DeskState;
import com.queueless.campus.model.Enums.CanteenLaneType;
import com.queueless.campus.model.Enums.TicketStatus;
import com.queueless.campus.model.Models.NotificationItem;
import com.queueless.campus.model.Models.NotificationPreferences;
import com.queueless.campus.model.QueueTicket;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Relational JDBC repository backed by embedded H2 (or PostgreSQL/MySQL in production).
 * Uses strictly parameterized queries and portable SQL statements.
 */
@Repository
public class CampusDatabaseRepository {
    private final JdbcTemplate jdbc;

    public CampusDatabaseRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public boolean hasSeededServices() {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM campus_services", Integer.class);
        return count != null && count > 0;
    }

    @Transactional
    public void saveService(CampusService service) {
        int updated = jdbc.update(
                "UPDATE campus_services SET queue_length = ?, active_counters = ?, average_service_time = ?, "
                        + "current_served_ticket = ?, total_served_today = ?, no_show_count = ?, updated_at = CURRENT_TIMESTAMP "
                        + "WHERE id = ?",
                service.getQueueLength(),
                service.getActiveCounters(),
                service.getAverageServiceTime(),
                service.getCurrentServedTicket(),
                service.getTotalServedToday(),
                service.getNoShowCount(),
                service.getId()
        );
        if (updated == 0) {
            jdbc.update(
                    "INSERT INTO campus_services (id, queue_length, active_counters, average_service_time, "
                            + "current_served_ticket, total_served_today, no_show_count) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    service.getId(),
                    service.getQueueLength(),
                    service.getActiveCounters(),
                    service.getAverageServiceTime(),
                    service.getCurrentServedTicket(),
                    service.getTotalServedToday(),
                    service.getNoShowCount()
            );
        }

        jdbc.update("DELETE FROM service_desks WHERE service_id = ?", service.getId());
        for (DeskState desk : service.getDesks()) {
            jdbc.update(
                    "INSERT INTO service_desks (service_id, desk_number, status, serving_ticket, pause_reason, paused_at) "
                            + "VALUES (?, ?, ?, ?, ?, ?)",
                    service.getId(),
                    desk.getDeskNumber(),
                    desk.getStatus(),
                    desk.getServingTicket(),
                    desk.getPauseReason(),
                    desk.getPausedAt()
            );
        }
    }

    public void loadServicesInto(Map<String, CampusService> targetMap) {
        jdbc.query("SELECT * FROM campus_services", rs -> {
            String id = rs.getString("id");
            CampusService service = targetMap.get(id);
            if (service == null) return;
            service.setQueueLength(rs.getInt("queue_length"));
            service.setActiveCounters(rs.getInt("active_counters"));
            service.setAverageServiceTime(rs.getDouble("average_service_time"));
            service.setCurrentServedTicket(rs.getString("current_served_ticket"));
            service.setTotalServedToday(rs.getInt("total_served_today"));
            service.setNoShowCount(rs.getInt("no_show_count"));
        });

        for (CampusService service : targetMap.values()) {
            List<DeskState> desks = jdbc.query(
                    "SELECT desk_number, status, serving_ticket, pause_reason, paused_at "
                            + "FROM service_desks WHERE service_id = ? ORDER BY desk_number ASC",
                    (rs, rowNum) -> new DeskState(
                            rs.getInt("desk_number"),
                            rs.getString("status"),
                            rs.getString("serving_ticket"),
                            rs.getString("pause_reason"),
                            rs.getString("paused_at")
                    ),
                    service.getId()
            );
            if (!desks.isEmpty()) {
                service.setDesks(desks);
            }
        }
    }

    @Transactional
    public void saveTickets(List<QueueTicket> tickets) {
        jdbc.update("DELETE FROM queue_tickets");
        for (QueueTicket t : tickets) {
            jdbc.update(
                    "INSERT INTO queue_tickets (id, ticket_number, service_id, service_name, service_location, "
                            + "student_name, student_id, initial_position, current_position, join_time, issued_at, "
                            + "estimated_turn_time, estimated_wait, status, counter_assigned, lane_type) "
                            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    t.getId(),
                    t.getTicketNumber(),
                    t.getServiceId(),
                    t.getServiceName(),
                    t.getServiceLocation(),
                    t.getStudentName(),
                    t.getStudentId(),
                    t.getInitialPosition(),
                    t.getCurrentPosition(),
                    t.getJoinTime(),
                    t.getIssuedAt(),
                    t.getEstimatedTurnTime(),
                    t.getEstimatedWait(),
                    t.getStatus().getValue(),
                    t.getCounterAssigned(),
                    t.getLaneType() != null ? t.getLaneType().getKey() : null
            );
        }
    }

    public List<QueueTicket> loadTickets() {
        return jdbc.query("SELECT * FROM queue_tickets ORDER BY issued_at DESC", this::mapTicket);
    }

    @Transactional
    public void saveNotifications(List<NotificationItem> items) {
        jdbc.update("DELETE FROM notifications");
        for (NotificationItem n : items) {
            jdbc.update(
                    "INSERT INTO notifications (id, title, message, timestamp_label, is_read, type, ticket_id, service_id) "
                            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    n.id(), n.title(), n.message(), n.timestamp(), n.read(), n.type(), n.ticketId(), n.serviceId()
            );
        }
    }

    public List<NotificationItem> loadNotifications() {
        return jdbc.query(
                "SELECT id, title, message, timestamp_label, is_read, type, ticket_id, service_id "
                        + "FROM notifications ORDER BY created_at DESC",
                (rs, rowNum) -> new NotificationItem(
                        rs.getString("id"),
                        rs.getString("title"),
                        rs.getString("message"),
                        rs.getString("timestamp_label"),
                        rs.getBoolean("is_read"),
                        rs.getString("type"),
                        rs.getString("ticket_id"),
                        rs.getString("service_id")
                )
        );
    }

    public void savePreference(String key, String value) {
        int updated = jdbc.update(
                "UPDATE user_preferences SET pref_value = ? WHERE pref_key = ?",
                value, key
        );
        if (updated == 0) {
            jdbc.update(
                    "INSERT INTO user_preferences (pref_key, pref_value) VALUES (?, ?)",
                    key, value
            );
        }
    }

    public Map<String, String> loadPreferences() {
        Map<String, String> prefs = new HashMap<>();
        jdbc.query("SELECT pref_key, pref_value FROM user_preferences", rs -> {
            prefs.put(rs.getString("pref_key"), rs.getString("pref_value"));
        });
        return prefs;
    }

    public void recordAnalyticsEvent(String serviceId, String eventType, Integer deskNumber, String note) {
        jdbc.update(
                "INSERT INTO daily_analytics (service_id, event_type, desk_number, note) VALUES (?, ?, ?, ?)",
                serviceId, eventType, deskNumber, note
        );
    }

    public void saveNotificationPreferences(NotificationPreferences prefs) {
        savePreference("notify_five_min_before", Boolean.toString(prefs.notifyFiveMinBefore()));
        savePreference("sound_enabled", Boolean.toString(prefs.soundEnabled()));
    }

    public NotificationPreferences loadNotificationPreferences() {
        Map<String, String> map = loadPreferences();
        boolean fiveMin = !map.containsKey("notify_five_min_before")
                || Boolean.parseBoolean(map.get("notify_five_min_before"));
        boolean sound = Boolean.parseBoolean(map.getOrDefault("sound_enabled", "false"));
        return new NotificationPreferences(fiveMin, sound);
    }

    public CanteenLaneType loadSelectedCanteenLane() {
        Map<String, String> map = loadPreferences();
        return CanteenLaneType.fromKey(map.getOrDefault("selected_canteen_lane", "hot_meal"));
    }

    private QueueTicket mapTicket(ResultSet rs, int rowNum) throws SQLException {
        QueueTicket t = new QueueTicket();
        t.setId(rs.getString("id"));
        t.setTicketNumber(rs.getString("ticket_number"));
        t.setServiceId(rs.getString("service_id"));
        t.setServiceName(rs.getString("service_name"));
        t.setServiceLocation(rs.getString("service_location"));
        t.setStudentName(rs.getString("student_name"));
        t.setStudentId(rs.getString("student_id"));
        t.setInitialPosition(rs.getInt("initial_position"));
        t.setCurrentPosition(rs.getInt("current_position"));
        t.setJoinTime(rs.getString("join_time"));
        t.setIssuedAt(rs.getString("issued_at"));
        t.setEstimatedTurnTime(rs.getString("estimated_turn_time"));
        t.setEstimatedWait(rs.getInt("estimated_wait"));

        String rawStatus = rs.getString("status");
        TicketStatus status = TicketStatus.WAITING;
        for (TicketStatus s : TicketStatus.values()) {
            if (s.getValue().equalsIgnoreCase(rawStatus)) {
                status = s;
                break;
            }
        }
        t.setStatus(status);

        int counter = rs.getInt("counter_assigned");
        if (!rs.wasNull()) {
            t.setCounterAssigned(counter);
        }

        String lane = rs.getString("lane_type");
        if (lane != null && !lane.isBlank()) {
            t.setLaneType(CanteenLaneType.fromKey(lane));
        }
        return t;
    }
}
