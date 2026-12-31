# QueueLess Campus (Java Edition)

Full-stack **Java 17 + Spring Boot 3** implementation of QueueLess Campus — a smart campus queue management and wait-time optimization platform with both Student and Admin portals.

## Features

- **Student Portal**: Live campus service cards, virtual queue tickets, scannable server-generated QR code passes (via ZXing) with full-screen modal, near-turn pulse indicator, Canteen Lanes with dynamic wait times, interactive Campus Map, wait-time comparison, productivity suggestions, and shortest-wait empty state.
- **Admin Operations**: Live **Now Serving** desk controls (`Call Next`, `Mark No-Show`, and `Pause Counter` with quick reasons like Restocking, Break, Shift Change, Maintenance), automatic wait-time recalculation across both Student Portal and Canteen Lanes, capacity planning calculator, and operational insights.
- **Smart Wait-Time Prediction Engine**: Calculates estimated wait times from queue length, open (non-paused) counters, average service pace, and historical surge factors, with confidence levels and plain-language explanations.
- **Proactive Alerts & Persistence**: Server-side JSON file persistence (`data/queueless-state.json`) plus browser preferences, automatic milestone notifications at `#5`, `#2`, and `#1`, in-app toast alerts, and an optional chime.
- **Mobile-First UI**: Sticky bottom navigation bar on small screens with a live ticket dot badge and responsive stacked tables/cards.

## Prerequisites

- Java **17** or newer
- Apache Maven **3.8+**

## How to Run

```bash
cd java-queueless-campus
mvn spring-boot:run
```

Then open **http://localhost:8080** in your browser.

To build an executable JAR instead:

```bash
cd java-queueless-campus
mvn clean package
java -jar target/queueless-campus-1.0.0.jar
```

## REST API Overview

- `GET /api/state` — Full campus snapshot (services, canteen lanes, tickets, notifications, insights, preferences)
- `POST /api/tickets` — Join a virtual queue (`{ serviceId, label?, laneType? }`)
- `DELETE /api/tickets/{ticketId}` — Leave a virtual queue
- `GET /api/tickets/{ticketId}/qr.svg` — Generate a scannable SVG QR pass encoding ticket ID, service name, and timestamp
- `PUT /api/preferences` — Update notification preferences (`notifyFiveMinBefore`, `soundEnabled`)
- `PUT /api/canteen/lane` — Save preferred canteen lane
- `POST /api/notifications/read-all` — Mark all notifications as read
- `DELETE /api/notifications` — Clear notification feed
- `POST /api/admin/services/{serviceId}/advance` — Call next student (optional `deskNumber`)
- `POST /api/admin/services/{serviceId}/desks/{deskNumber}/no-show` — Mark current ticket as no-show and advance
- `POST /api/admin/services/{serviceId}/desks/{deskNumber}/pause` — Pause a counter with reason
- `POST /api/admin/services/{serviceId}/desks/{deskNumber}/resume` — Reopen a paused counter
- `PUT /api/admin/services/{serviceId}/capacity` — Adjust counter count or average service time
- `POST /api/admin/capacity-plan` — Calculate projected wait time impact
- `GET /api/analytics/bottlenecks` — Retrieve campus bottleneck metrics
