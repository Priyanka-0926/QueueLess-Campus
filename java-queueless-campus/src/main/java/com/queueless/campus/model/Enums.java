package com.queueless.campus.model;

import com.fasterxml.jackson.annotation.JsonValue;

public final class Enums {
    private Enums() {}

    public enum ServiceId {
        CANTEEN("canteen", "C"),
        ADMIN("admin", "A"),
        LAB("lab", "L"),
        LIBRARY("library", "B"),
        HELPDESK("helpdesk", "H"),
        PRINTING("printing", "P");

        private final String id;
        private final String prefix;

        ServiceId(String id, String prefix) {
            this.id = id;
            this.prefix = prefix;
        }

        @JsonValue
        public String getId() {
            return id;
        }

        public String getPrefix() {
            return prefix;
        }

        public static ServiceId fromId(String value) {
            for (ServiceId sid : values()) {
                if (sid.id.equalsIgnoreCase(value)) {
                    return sid;
                }
            }
            throw new IllegalArgumentException("Unknown service ID: " + value);
        }
    }

    public enum CongestionStatus {
        LOW("Low"),
        MODERATE("Moderate"),
        BUSY("Busy"),
        VERY_BUSY("Very Busy");

        private final String label;

        CongestionStatus(String label) {
            this.label = label;
        }

        @JsonValue
        public String getLabel() {
            return label;
        }
    }

    public enum ConfidenceLevel {
        HIGH("High"),
        MEDIUM("Medium"),
        LOW("Low");

        private final String label;

        ConfidenceLevel(String label) {
            this.label = label;
        }

        @JsonValue
        public String getLabel() {
            return label;
        }
    }

    public enum PauseReason {
        RESTOCKING("Restocking"),
        BREAK("Break"),
        SHIFT_CHANGE("Shift Change"),
        MAINTENANCE("Maintenance");

        private final String label;

        PauseReason(String label) {
            this.label = label;
        }

        @JsonValue
        public String getLabel() {
            return label;
        }

        public static PauseReason fromLabel(String label) {
            if (label == null || label.isBlank()) {
                return BREAK;
            }
            for (PauseReason r : values()) {
                if (r.label.equalsIgnoreCase(label) || r.name().equalsIgnoreCase(label)) {
                    return r;
                }
            }
            return BREAK;
        }
    }

    public enum CanteenLaneType {
        EXPRESS("express", "Express"),
        HOT_MEAL("hot_meal", "Hot Kitchen"),
        BEVERAGE("beverage", "Cafe");

        private final String key;
        private final String displayLabel;

        CanteenLaneType(String key, String displayLabel) {
            this.key = key;
            this.displayLabel = displayLabel;
        }

        @JsonValue
        public String getKey() {
            return key;
        }

        public String getDisplayLabel() {
            return displayLabel;
        }

        public static CanteenLaneType fromKey(String key) {
            if (key == null || key.isBlank()) {
                return HOT_MEAL;
            }
            for (CanteenLaneType type : values()) {
                if (type.key.equalsIgnoreCase(key) || type.name().equalsIgnoreCase(key)) {
                    return type;
                }
            }
            return HOT_MEAL;
        }
    }

    public enum TicketStatus {
        WAITING("waiting"),
        ALMOST_UP("almost_up"),
        CALLED("called"),
        COMPLETED("completed"),
        CANCELLED("cancelled");

        private final String value;

        TicketStatus(String value) {
            this.value = value;
        }

        @JsonValue
        public String getValue() {
            return value;
        }
    }
}
