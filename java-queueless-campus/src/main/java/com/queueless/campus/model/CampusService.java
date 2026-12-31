package com.queueless.campus.model;

import com.queueless.campus.model.Enums.*;
import com.queueless.campus.model.Models.*;
import java.util.ArrayList;
import java.util.List;

public class CampusService {
    private String id;
    private String name;
    private String shortName;
    private String category;
    private String location;
    private String buildingCode;
    private String floor;
    private String description;
    private String iconName;
    private int queueLength;
    private int activeCounters;
    private int maxCounters;
    private double averageServiceTime;
    private int estimatedWait;
    private CongestionStatus status;
    private double historicalSurgeFactor;
    private List<HourlyDemand> hourlyDemand = new ArrayList<>();
    private BestTimeWindow bestTimeWindow;
    private Coordinates coordinates;
    private ConfidenceLevel confidence;
    private String aiExplanation;
    private String currentServedTicket;
    private int totalServedToday;
    private int walkingMinutesFromQuad;
    private List<DeskState> desks = new ArrayList<>();
    private int noShowCount;

    public CampusService() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getShortName() { return shortName; }
    public void setShortName(String shortName) { this.shortName = shortName; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getBuildingCode() { return buildingCode; }
    public void setBuildingCode(String buildingCode) { this.buildingCode = buildingCode; }

    public String getFloor() { return floor; }
    public void setFloor(String floor) { this.floor = floor; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getIconName() { return iconName; }
    public void setIconName(String iconName) { this.iconName = iconName; }

    public int getQueueLength() { return queueLength; }
    public void setQueueLength(int queueLength) { this.queueLength = queueLength; }

    public int getActiveCounters() { return activeCounters; }
    public void setActiveCounters(int activeCounters) { this.activeCounters = activeCounters; }

    public int getMaxCounters() { return maxCounters; }
    public void setMaxCounters(int maxCounters) { this.maxCounters = maxCounters; }

    public double getAverageServiceTime() { return averageServiceTime; }
    public void setAverageServiceTime(double averageServiceTime) { this.averageServiceTime = averageServiceTime; }

    public int getEstimatedWait() { return estimatedWait; }
    public void setEstimatedWait(int estimatedWait) { this.estimatedWait = estimatedWait; }

    public CongestionStatus getStatus() { return status; }
    public void setStatus(CongestionStatus status) { this.status = status; }

    public double getHistoricalSurgeFactor() { return historicalSurgeFactor; }
    public void setHistoricalSurgeFactor(double historicalSurgeFactor) { this.historicalSurgeFactor = historicalSurgeFactor; }

    public List<HourlyDemand> getHourlyDemand() { return hourlyDemand; }
    public void setHourlyDemand(List<HourlyDemand> hourlyDemand) { this.hourlyDemand = hourlyDemand; }

    public BestTimeWindow getBestTimeWindow() { return bestTimeWindow; }
    public void setBestTimeWindow(BestTimeWindow bestTimeWindow) { this.bestTimeWindow = bestTimeWindow; }

    public Coordinates getCoordinates() { return coordinates; }
    public void setCoordinates(Coordinates coordinates) { this.coordinates = coordinates; }

    public ConfidenceLevel getConfidence() { return confidence; }
    public void setConfidence(ConfidenceLevel confidence) { this.confidence = confidence; }

    public String getAiExplanation() { return aiExplanation; }
    public void setAiExplanation(String aiExplanation) { this.aiExplanation = aiExplanation; }

    public String getCurrentServedTicket() { return currentServedTicket; }
    public void setCurrentServedTicket(String currentServedTicket) { this.currentServedTicket = currentServedTicket; }

    public int getTotalServedToday() { return totalServedToday; }
    public void setTotalServedToday(int totalServedToday) { this.totalServedToday = totalServedToday; }

    public int getWalkingMinutesFromQuad() { return walkingMinutesFromQuad; }
    public void setWalkingMinutesFromQuad(int walkingMinutesFromQuad) { this.walkingMinutesFromQuad = walkingMinutesFromQuad; }

    public List<DeskState> getDesks() { return desks; }
    public void setDesks(List<DeskState> desks) { this.desks = desks; }

    public int getNoShowCount() { return noShowCount; }
    public void setNoShowCount(int noShowCount) { this.noShowCount = noShowCount; }
}
