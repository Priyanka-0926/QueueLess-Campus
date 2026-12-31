package com.queueless.campus.service;

import com.queueless.campus.model.CampusService;
import com.queueless.campus.model.DeskState;
import com.queueless.campus.model.Enums.*;
import com.queueless.campus.model.Models.*;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class CampusDataSeed {
    private CampusDataSeed() {}

    public static Map<String, CampusService> createInitialServices() {
        Map<String, CampusService> map = new LinkedHashMap<>();

        map.put("canteen", buildService(
                "canteen", "Campus Dining Canteen", "Canteen", "Dining & Refreshments",
                "Student Union Pavilion, Ground Floor", "SU-G01", "Ground Floor",
                "Main campus food court with hot meal stations, salad bar, and grab-and-go counters.",
                "UtensilsCrossed", 22, 3, 5, 2.2, 1.32, "C-082", 312, 2,
                new Coordinates(28, 35),
                new BestTimeWindow("1:30 PM", "2:45 PM", "Post-lunch transition sees a 60% decline in transaction volume.", 5),
                List.of(
                        new HourlyDemand(8, "8 AM", 4, 6, CongestionStatus.LOW),
                        new HourlyDemand(9, "9 AM", 6, 8, CongestionStatus.LOW),
                        new HourlyDemand(10, "10 AM", 9, 12, CongestionStatus.MODERATE),
                        new HourlyDemand(11, "11 AM", 14, 18, CongestionStatus.BUSY),
                        new HourlyDemand(12, "12 PM", 24, 34, CongestionStatus.VERY_BUSY),
                        new HourlyDemand(13, "1 PM", 18, 26, CongestionStatus.BUSY),
                        new HourlyDemand(14, "2 PM", 6, 8, CongestionStatus.LOW),
                        new HourlyDemand(15, "3 PM", 8, 11, CongestionStatus.LOW),
                        new HourlyDemand(16, "4 PM", 11, 15, CongestionStatus.MODERATE),
                        new HourlyDemand(17, "5 PM", 19, 28, CongestionStatus.BUSY),
                        new HourlyDemand(18, "6 PM", 12, 16, CongestionStatus.MODERATE)
                )
        ));

        map.put("admin", buildService(
                "admin", "Administration Office", "Administration", "Registrar & Student Affairs",
                "Chancellor Hall, Wing B, Room 104", "CH-104", "1st Floor",
                "Course registration, transcript authentication, tuition payments, and official documents.",
                "Building2", 38, 2, 4, 4.5, 1.45, "A-042", 148, 4,
                new Coordinates(70, 25),
                new BestTimeWindow("1:00 PM", "2:30 PM", "Historical demand is typically 45% lower during early afternoon hours.", 12),
                List.of(
                        new HourlyDemand(8, "8 AM", 8, 5, CongestionStatus.LOW),
                        new HourlyDemand(9, "9 AM", 18, 15, CongestionStatus.BUSY),
                        new HourlyDemand(10, "10 AM", 36, 38, CongestionStatus.VERY_BUSY),
                        new HourlyDemand(11, "11 AM", 38, 42, CongestionStatus.VERY_BUSY),
                        new HourlyDemand(12, "12 PM", 28, 30, CongestionStatus.BUSY),
                        new HourlyDemand(13, "1 PM", 12, 12, CongestionStatus.MODERATE),
                        new HourlyDemand(14, "2 PM", 10, 9, CongestionStatus.MODERATE),
                        new HourlyDemand(15, "3 PM", 22, 24, CongestionStatus.BUSY),
                        new HourlyDemand(16, "4 PM", 16, 18, CongestionStatus.MODERATE),
                        new HourlyDemand(17, "5 PM", 7, 6, CongestionStatus.LOW)
                )
        ));

        map.put("lab", buildService(
                "lab", "Turing Computer Lab", "Computer Lab", "Computing & Software Facilities",
                "Engineering Complex, 2nd Floor, Room 220", "ENG-220", "2nd Floor",
                "High-performance GPU workstations, compiler environments, and specialized engineering software.",
                "Monitor", 17, 2, 3, 3.0, 1.15, "L-019", 185, 3,
                new Coordinates(82, 65),
                new BestTimeWindow("8:30 AM", "10:00 AM", "Morning lab hours offer immediate terminal access before workshops.", 4),
                List.of(
                        new HourlyDemand(8, "8 AM", 3, 2, CongestionStatus.LOW),
                        new HourlyDemand(9, "9 AM", 5, 5, CongestionStatus.LOW),
                        new HourlyDemand(10, "10 AM", 12, 14, CongestionStatus.MODERATE),
                        new HourlyDemand(11, "11 AM", 16, 18, CongestionStatus.BUSY),
                        new HourlyDemand(12, "12 PM", 20, 22, CongestionStatus.BUSY),
                        new HourlyDemand(13, "1 PM", 22, 25, CongestionStatus.BUSY),
                        new HourlyDemand(14, "2 PM", 18, 19, CongestionStatus.BUSY),
                        new HourlyDemand(15, "3 PM", 15, 16, CongestionStatus.MODERATE),
                        new HourlyDemand(16, "4 PM", 10, 11, CongestionStatus.MODERATE),
                        new HourlyDemand(17, "5 PM", 6, 7, CongestionStatus.LOW),
                        new HourlyDemand(18, "6 PM", 4, 4, CongestionStatus.LOW)
                )
        ));

        map.put("library", buildService(
                "library", "Central Academic Library", "Library", "Circulation & Research Desk",
                "Main Quad, Library Tower, Level 1", "LIB-100", "1st Floor",
                "Book reservations, course reserves checkout, study room key pick-up, and research consultation.",
                "BookOpen", 6, 4, 4, 2.0, 0.95, "B-094", 420, 1,
                new Coordinates(45, 55),
                new BestTimeWindow("11:00 AM", "3:00 PM", "Consistent rapid checkout across 4 active circulation desks.", 3),
                List.of(
                        new HourlyDemand(8, "8 AM", 2, 2, CongestionStatus.LOW),
                        new HourlyDemand(9, "9 AM", 3, 4, CongestionStatus.LOW),
                        new HourlyDemand(10, "10 AM", 5, 7, CongestionStatus.LOW),
                        new HourlyDemand(11, "11 AM", 4, 6, CongestionStatus.LOW),
                        new HourlyDemand(12, "12 PM", 6, 9, CongestionStatus.LOW),
                        new HourlyDemand(13, "1 PM", 5, 8, CongestionStatus.LOW),
                        new HourlyDemand(14, "2 PM", 4, 6, CongestionStatus.LOW),
                        new HourlyDemand(15, "3 PM", 7, 10, CongestionStatus.MODERATE),
                        new HourlyDemand(16, "4 PM", 8, 12, CongestionStatus.MODERATE),
                        new HourlyDemand(17, "5 PM", 5, 7, CongestionStatus.LOW),
                        new HourlyDemand(18, "6 PM", 3, 4, CongestionStatus.LOW)
                )
        ));

        map.put("helpdesk", buildService(
                "helpdesk", "Student IT & Help Desk", "Help Desk", "IT Support & Campus Assistance",
                "Technology Center, Ground Floor Atrium", "TC-012", "Ground Floor",
                "Campus Wi-Fi configuration, student portal passwords, software licensing, and hardware diagnostics.",
                "Headphones", 11, 2, 3, 3.5, 1.08, "H-031", 96, 3,
                new Coordinates(22, 72),
                new BestTimeWindow("9:00 AM", "10:30 AM", "Low morning queues before afternoon technical requests.", 6),
                List.of(
                        new HourlyDemand(8, "8 AM", 4, 3, CongestionStatus.LOW),
                        new HourlyDemand(9, "9 AM", 6, 5, CongestionStatus.LOW),
                        new HourlyDemand(10, "10 AM", 12, 10, CongestionStatus.MODERATE),
                        new HourlyDemand(11, "11 AM", 15, 13, CongestionStatus.MODERATE),
                        new HourlyDemand(12, "12 PM", 14, 12, CongestionStatus.MODERATE),
                        new HourlyDemand(13, "1 PM", 18, 15, CongestionStatus.BUSY),
                        new HourlyDemand(14, "2 PM", 14, 11, CongestionStatus.MODERATE),
                        new HourlyDemand(15, "3 PM", 10, 8, CongestionStatus.MODERATE),
                        new HourlyDemand(16, "4 PM", 7, 5, CongestionStatus.LOW),
                        new HourlyDemand(17, "5 PM", 5, 4, CongestionStatus.LOW)
                )
        ));

        map.put("printing", buildService(
                "printing", "Print & Photocopy Express", "Printing Hub", "Reprographics & Binding",
                "Student Hub, Basement Floor, Room B-08", "SH-B08", "Basement",
                "High-speed color printing, large-format engineering plotting, thesis binding, and scanning services.",
                "Printer", 14, 2, 4, 2.8, 1.20, "P-058", 240, 2,
                new Coordinates(58, 78),
                new BestTimeWindow("2:30 PM", "4:00 PM", "Mid-afternoon lull between morning submissions and evening turn-ins.", 5),
                List.of(
                        new HourlyDemand(8, "8 AM", 6, 5, CongestionStatus.LOW),
                        new HourlyDemand(9, "9 AM", 16, 15, CongestionStatus.BUSY),
                        new HourlyDemand(10, "10 AM", 22, 20, CongestionStatus.BUSY),
                        new HourlyDemand(11, "11 AM", 18, 16, CongestionStatus.BUSY),
                        new HourlyDemand(12, "12 PM", 12, 11, CongestionStatus.MODERATE),
                        new HourlyDemand(13, "1 PM", 15, 14, CongestionStatus.MODERATE),
                        new HourlyDemand(14, "2 PM", 8, 7, CongestionStatus.LOW),
                        new HourlyDemand(15, "3 PM", 7, 6, CongestionStatus.LOW),
                        new HourlyDemand(16, "4 PM", 18, 17, CongestionStatus.BUSY),
                        new HourlyDemand(17, "5 PM", 14, 13, CongestionStatus.MODERATE)
                )
        ));

        return map;
    }

    public static List<CanteenLane> createBaseCanteenLanes() {
        return List.of(
                new CanteenLane(
                        "lane-express",
                        "Express Grab & Go (Beverages, Salads, Sandwiches)",
                        CanteenLaneType.EXPRESS,
                        "Pre-packaged items, cold brew, bakery pastries, and automated barcode checkout.",
                        4, 2, 0.8, 3, CongestionStatus.LOW, 0, List.of()
                ),
                new CanteenLane(
                        "lane-hotmeal",
                        "Hot Kitchen & Daily Chef Specials",
                        CanteenLaneType.HOT_MEAL,
                        "Made-to-order entrees, grill station, noodle bowls, and hot buffet plates.",
                        19, 2, 2.4, 22, CongestionStatus.BUSY, 0, List.of()
                ),
                new CanteenLane(
                        "lane-cafe",
                        "Barista Coffee & Smoothie Counter",
                        CanteenLaneType.BEVERAGE,
                        "Fresh espresso beverages, matcha lattes, and blended fruit smoothies.",
                        7, 1, 1.5, 8, CongestionStatus.MODERATE, 0, List.of()
                )
        );
    }

    public static List<ProductivitySuggestion> createProductivitySuggestions() {
        return List.of(
                new ProductivitySuggestion("sug-1", "Review Lecture Flashcards", 10, "Study",
                        "Use your phone to review 20 cards on Anki or Quizlet while relaxing in the Quad courtyard.",
                        "Central Lawn benches (1 min away)"),
                new ProductivitySuggestion("sug-2", "Pick up Reserved Book at Library", 8, "Quick Errand",
                        "Central Library is only 1 min away and typically has zero queue. Fast grab-and-go.",
                        "Library Express Shelf"),
                new ProductivitySuggestion("sug-3", "Recharge at Quad Botanical Garden", 15, "Wellness",
                        "Take a short 1,200 step stroll through the shaded campus garden to reset focus.",
                        "Botanical Walkway"),
                new ProductivitySuggestion("sug-4", "Draft Project Email / Check Canvas", 12, "Campus Life",
                        "Clear your student inbox or review the rubric for upcoming midterms.",
                        "Student Lounge, Level 2"),
                new ProductivitySuggestion("sug-5", "Refill Water & Quick Snack", 7, "Wellness",
                        "Hydration station and snack vending machine are located right outside Room 102.",
                        "Hallway Foyer B")
        );
    }

    public static List<BottleneckMetric> createBottleneckMetrics() {
        return List.of(
                new BottleneckMetric("admin", "Administration Office", "10:00 AM – 12:00 PM", 48, 32.5, 2, "Critical",
                        "Course drop/add deadline + manual document verification."),
                new BottleneckMetric("canteen", "Campus Dining Canteen", "12:00 PM – 1:30 PM", 36, 21.0, 1, "Moderate",
                        "Synchronous class dismissal creating concentrated lunch crowd."),
                new BottleneckMetric("lab", "Turing Computer Lab", "1:00 PM – 3:00 PM", 24, 17.8, 1, "Moderate",
                        "High software licensing demand during lab assignments."),
                new BottleneckMetric("printing", "Print & Photocopy Express", "9:30 AM – 11:00 AM", 21, 14.5, 0, "Nominal",
                        "Assignment submission mornings; self-service kiosks absorb load."),
                new BottleneckMetric("helpdesk", "Student IT & Help Desk", "11:00 AM – 1:00 PM", 16, 13.2, 0, "Nominal",
                        "Two-factor auth updates during semester start."),
                new BottleneckMetric("library", "Central Academic Library", "3:00 PM – 4:30 PM", 10, 4.8, 0, "Nominal",
                        "Smooth circulation flow; 4 counters comfortably meet peak load.")
        );
    }

    private static CampusService buildService(
            String id, String name, String shortName, String category, String location,
            String buildingCode, String floor, String description, String iconName,
            int queueLength, int activeCounters, int maxCounters, double avgServiceTime,
            double surgeFactor, String currentTicket, int totalServed, int walkMinutes,
            Coordinates coords, BestTimeWindow bestWindow, List<HourlyDemand> hourlyDemand
    ) {
        CampusService s = new CampusService();
        s.setId(id);
        s.setName(name);
        s.setShortName(shortName);
        s.setCategory(category);
        s.setLocation(location);
        s.setBuildingCode(buildingCode);
        s.setFloor(floor);
        s.setDescription(description);
        s.setIconName(iconName);
        s.setQueueLength(queueLength);
        s.setActiveCounters(activeCounters);
        s.setMaxCounters(maxCounters);
        s.setAverageServiceTime(avgServiceTime);
        s.setHistoricalSurgeFactor(surgeFactor);
        s.setCurrentServedTicket(currentTicket);
        s.setTotalServedToday(totalServed);
        s.setWalkingMinutesFromQuad(walkMinutes);
        s.setCoordinates(coords);
        s.setBestTimeWindow(bestWindow);
        s.setHourlyDemand(hourlyDemand);
        s.setNoShowCount(0);

        String[] parts = currentTicket.split("-");
        String prefix = parts[0];
        int num = Integer.parseInt(parts[1]);
        List<DeskState> desks = new ArrayList<>();
        for (int i = 0; i < activeCounters; i++) {
            String code = String.format("%s-%03d", prefix, Math.max(1, num - i));
            desks.add(new DeskState(i + 1, "active", code, null, null));
        }
        s.setDesks(desks);
        return s;
    }
}
