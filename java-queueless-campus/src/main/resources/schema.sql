-- QueueLess Campus Relational Database Schema
-- Compatible with embedded H2 (default) and easily adaptable to PostgreSQL/MySQL

CREATE TABLE IF NOT EXISTS campus_services (
    id VARCHAR(32) PRIMARY KEY,
    queue_length INT NOT NULL,
    active_counters INT NOT NULL,
    average_service_time DOUBLE PRECISION NOT NULL,
    current_served_ticket VARCHAR(20) NOT NULL,
    total_served_today INT NOT NULL,
    no_show_count INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS service_desks (
    service_id VARCHAR(32) NOT NULL,
    desk_number INT NOT NULL,
    status VARCHAR(16) NOT NULL,
    serving_ticket VARCHAR(20) NOT NULL,
    pause_reason VARCHAR(64),
    paused_at VARCHAR(32),
    PRIMARY KEY (service_id, desk_number),
    FOREIGN KEY (service_id) REFERENCES campus_services(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS queue_tickets (
    id VARCHAR(64) PRIMARY KEY,
    ticket_number VARCHAR(20) NOT NULL,
    service_id VARCHAR(32) NOT NULL,
    service_name VARCHAR(160) NOT NULL,
    service_location VARCHAR(160) NOT NULL,
    student_name VARCHAR(100) NOT NULL,
    student_id VARCHAR(40) NOT NULL,
    initial_position INT NOT NULL,
    current_position INT NOT NULL,
    join_time VARCHAR(32) NOT NULL,
    issued_at VARCHAR(64) NOT NULL,
    estimated_turn_time VARCHAR(32) NOT NULL,
    estimated_wait INT NOT NULL,
    status VARCHAR(24) NOT NULL,
    counter_assigned INT,
    lane_type VARCHAR(24),
    FOREIGN KEY (service_id) REFERENCES campus_services(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    message VARCHAR(512) NOT NULL,
    timestamp_label VARCHAR(40) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    type VARCHAR(32) NOT NULL,
    ticket_id VARCHAR(64),
    service_id VARCHAR(32),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_preferences (
    pref_key VARCHAR(40) PRIMARY KEY,
    pref_value VARCHAR(120) NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_analytics (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    service_id VARCHAR(32) NOT NULL,
    event_type VARCHAR(32) NOT NULL,
    desk_number INT,
    note VARCHAR(255),
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
