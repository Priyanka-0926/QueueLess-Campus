package com.queueless.campus.model;

public class DeskState {
    private int deskNumber;
    private String status; // "active" or "paused"
    private String servingTicket;
    private String pauseReason;
    private String pausedAt;

    public DeskState() {}

    public DeskState(int deskNumber, String status, String servingTicket, String pauseReason, String pausedAt) {
        this.deskNumber = deskNumber;
        this.status = status;
        this.servingTicket = servingTicket;
        this.pauseReason = pauseReason;
        this.pausedAt = pausedAt;
    }

    public int getDeskNumber() { return deskNumber; }
    public void setDeskNumber(int deskNumber) { this.deskNumber = deskNumber; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getServingTicket() { return servingTicket; }
    public void setServingTicket(String servingTicket) { this.servingTicket = servingTicket; }

    public String getPauseReason() { return pauseReason; }
    public void setPauseReason(String pauseReason) { this.pauseReason = pauseReason; }

    public String getPausedAt() { return pausedAt; }
    public void setPausedAt(String pausedAt) { this.pausedAt = pausedAt; }
}
