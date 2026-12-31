package com.queueless.campus.model;

import com.queueless.campus.model.Enums.*;

public class QueueTicket {
    private String id;
    private String ticketNumber;
    private String serviceId;
    private String serviceName;
    private String serviceLocation;
    private String studentName;
    private String studentId;
    private int initialPosition;
    private int currentPosition;
    private String joinTime;
    private String issuedAt;
    private String estimatedTurnTime;
    private int estimatedWait;
    private TicketStatus status;
    private Integer counterAssigned;
    private CanteenLaneType laneType;

    public QueueTicket() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTicketNumber() { return ticketNumber; }
    public void setTicketNumber(String ticketNumber) { this.ticketNumber = ticketNumber; }

    public String getServiceId() { return serviceId; }
    public void setServiceId(String serviceId) { this.serviceId = serviceId; }

    public String getServiceName() { return serviceName; }
    public void setServiceName(String serviceName) { this.serviceName = serviceName; }

    public String getServiceLocation() { return serviceLocation; }
    public void setServiceLocation(String serviceLocation) { this.serviceLocation = serviceLocation; }

    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }

    public String getStudentId() { return studentId; }
    public void setStudentId(String studentId) { this.studentId = studentId; }

    public int getInitialPosition() { return initialPosition; }
    public void setInitialPosition(int initialPosition) { this.initialPosition = initialPosition; }

    public int getCurrentPosition() { return currentPosition; }
    public void setCurrentPosition(int currentPosition) { this.currentPosition = currentPosition; }

    public String getJoinTime() { return joinTime; }
    public void setJoinTime(String joinTime) { this.joinTime = joinTime; }

    public String getIssuedAt() { return issuedAt; }
    public void setIssuedAt(String issuedAt) { this.issuedAt = issuedAt; }

    public String getEstimatedTurnTime() { return estimatedTurnTime; }
    public void setEstimatedTurnTime(String estimatedTurnTime) { this.estimatedTurnTime = estimatedTurnTime; }

    public int getEstimatedWait() { return estimatedWait; }
    public void setEstimatedWait(int estimatedWait) { this.estimatedWait = estimatedWait; }

    public TicketStatus getStatus() { return status; }
    public void setStatus(TicketStatus status) { this.status = status; }

    public Integer getCounterAssigned() { return counterAssigned; }
    public void setCounterAssigned(Integer counterAssigned) { this.counterAssigned = counterAssigned; }

    public CanteenLaneType getLaneType() { return laneType; }
    public void setLaneType(CanteenLaneType laneType) { this.laneType = laneType; }
}
