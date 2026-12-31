# QueueLess Campus

**QueueLess Campus** is a smart campus queue management and waiting-time optimization platform built to eliminate unnecessary physical waiting across dining halls, administrative offices, computer labs, libraries, help desks, and printing centers.

This repository includes **two complete implementations**:
1. **React + TypeScript + Vite Web App** (root directory) — instant browser-first frontend with `localStorage` persistence.
2. **Full-Stack Java 17 + Spring Boot 3 + SQL Edition** (`java-queueless-campus/`) — end-to-end backend, relational SQL database (H2 persistent / PostgreSQL-ready), ZXing QR generation, HTTPS/TLS profile, and HTML/CSS/JS frontend.

---

## Key Features

### Student Portal
- **Live Campus Services**: View current queue length, estimated wait time, open/paused counters, congestion status (`Low`, `Moderate`, `Busy`, `Very Busy`), and best visit window for Canteen, Administration Office, Computer Lab, Library, IT Help Desk, and Printing Hub.
- **Virtual Queue Tickets & Scannable QR Pass**: Join any queue remotely, track live progress, view a crisp vector SVG QR code encoding ticket ID, service name, and timestamp, and open a high-contrast **Full-Screen Pass** modal for counter scanning.
- **Proactive Alerts & Preferences**: Subtle pulse warning when within 3 positions of your turn, in-app toast alerts at `#5`, `#2`, and `#1`, a **Notify me 5 mins before turn** toggle, and an optional chime.
- **Canteen Lanes**: Disaggregated live lanes for *Express Grab & Go*, *Hot Kitchen & Daily Specials*, and *Barista Coffee & Smoothies* with an hourly wait-time forecast that reacts immediately when counters are paused.
- **Interactive Campus Map & Wait Comparison**: Stylized SVG campus map with live congestion markers plus a side-by-side comparison view ranked by shortest wait.
- **Productive Wait Suggestions**: Nearby study, errand, and wellness suggestions matched to your remaining wait time.
- **Polished Empty States & Mobile-First UI**: Empty *My Tickets* state jumps straight to the shortest-wait service, with a sticky mobile bottom navigation bar and live active-ticket indicator dot.

### Administrator Operations Portal
- **Live "Now Serving" Desk Controls**: Per-counter control strip with **Call Next**, **Mark No-Show**, and **Pause Counter** (with quick reasons: *Restocking*, *Break*, *Shift Change*, *Maintenance*) plus **Resume Counter**.
- **Real-Time Wait Recalculation**: Pausing or reopening any counter immediately updates estimated waits and status across both the Student Portal and Canteen Lanes.
- **Queue Monitor**: Responsive table on desktop (stacked cards on mobile) showing served/no-show counts and live counter allocation controls.
- **Wait-Time Analytics, Capacity Planning & Insights**: Bottleneck summary, projected wait-reduction calculator, and staffing recommendations.

### Smart Wait-Time Prediction Engine
Estimated waits dynamically adjust based on:
- Current queue length
- Number of **active (non-paused)** counters
- Average service pace per student
- Historical peak demand / surge factors

Results include a **confidence indicator** (`High`, `Medium`, `Low`) and a plain-language explanation of what drives the wait time.

---

## Repository Structure

```text
.
├── src/                        # React + TypeScript + Vite web application
│   ├── components/
│   │   ├── admin/              # Operations overview, desk controls, analytics, capacity planner
│   │   ├── canteen/            # Canteen lanes & hourly wait chart
│   │   ├── common/             # Notification drawer & toast alert container
│   │   ├── layout/             # Top header & sticky mobile bottom navigation
│   │   ├── map/                # Interactive SVG campus service map
│   │   └── student/            # Service cards, active ticket, QR code & full-screen pass modal
│   ├── context/                # QueueContext (live updates, localStorage persistence, alerts)
│   ├── data/                   # Campus service & canteen lane baselines
│   ├── services/               # Wait-time prediction engine
│   ├── types/                  # TypeScript domain models
│   └── utils/                  # Optional Web Audio notification chime
├── java-queueless-campus/      # Full-stack Java 17 + Spring Boot 3 + SQL edition
│   ├── pom.xml
│   ├── README.md
│   └── src/main/
│       ├── java/com/queueless/campus/
│       │   ├── config/         # HTTP/HTTPS security headers filter
│       │   ├── controller/     # REST API controller
│       │   ├── model/          # Domain models & DTO records
│       │   ├── repository/     # Parameterized Spring JDBC SQL repository
│       │   └── service/        # Prediction engine, ZXing QR service & queue manager
│       └── resources/
│           ├── schema.sql      # Normalized SQL schema (H2 / PostgreSQL-ready)
│           ├── application.properties
│           ├── application-https.properties
│           └── static/         # HTML5, CSS3 & JavaScript frontend
├── index.html
├── package.json
└── vite.config.ts
```

---

## Getting Started

### Option 1: React + TypeScript Web App (Root)

**Prerequisites**: Node.js 18+

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

---

### Option 2: Full-Stack Java + Spring Boot + SQL (`java-queueless-campus/`)

**Prerequisites**: Java 17+, Apache Maven 3.8+

```bash
cd java-queueless-campus
mvn spring-boot:run
```

- Web app: `http://localhost:8080`
- Embedded H2 SQL console: `http://localhost:8080/h2-console`
  - JDBC URL: `jdbc:h2:file:./data/queueless-db`
  - Username: `sa` (blank password)

#### Enable HTTPS (TLS) Locally

```bash
keytool -genkeypair -alias queueless -keyalg RSA -keysize 2048 \
  -storetype PKCS12 -keystore keystore.p12 -validity 365

SSL_KEYSTORE_PASSWORD=yourpassword mvn spring-boot:run -Dspring-boot.run.profiles=https
```

- Secure web app: `https://localhost:8443`

#### Switch to PostgreSQL in Production
1. Uncomment the `postgresql` dependency in `java-queueless-campus/pom.xml`.
2. Update the datasource URL, username, and password in `java-queueless-campus/src/main/resources/application.properties`.

---

## Java REST API Summary

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/state` | Full campus snapshot (services, lanes, tickets, alerts, insights) |
| `POST` | `/api/tickets` | Join a virtual queue (`{ serviceId, label?, laneType? }`) |
| `DELETE` | `/api/tickets/{ticketId}` | Leave a virtual queue |
| `GET` | `/api/tickets/{ticketId}/qr.svg` | Generate a scannable SVG QR pass via ZXing |
| `PUT` | `/api/preferences` | Update 5-minute alert & chime preferences |
| `PUT` | `/api/canteen/lane` | Save preferred canteen lane |
| `POST` | `/api/notifications/read-all` | Mark all notifications as read |
| `DELETE` | `/api/notifications` | Clear notification feed |
| `POST` | `/api/admin/services/{serviceId}/advance` | Call next student at a service or specific desk |
| `POST` | `/api/admin/services/{serviceId}/desks/{deskNumber}/no-show` | Mark ticket as no-show and advance |
| `POST` | `/api/admin/services/{serviceId}/desks/{deskNumber}/pause` | Pause counter with reason |
| `POST` | `/api/admin/services/{serviceId}/desks/{deskNumber}/resume` | Reopen paused counter |
| `PUT` | `/api/admin/services/{serviceId}/capacity` | Adjust counter count or average pace |
| `POST` | `/api/admin/capacity-plan` | Project wait-time reduction |
| `GET` | `/api/analytics/bottlenecks` | Retrieve bottleneck metrics |

---

## Database Schema (`schema.sql`)

- `campus_services` — live queue counts, open counters, service pace, served & no-show totals
- `service_desks` — per-counter ticket & pause status/reason
- `queue_tickets` — active virtual queue passes, positions, timestamps, and lane type
- `notifications` — alert history
- `user_preferences` — notification, chime, and canteen lane settings
- `daily_analytics` — append-only event log (`JOIN`, `LEAVE`, `SERVED`, `NO_SHOW`, `PAUSE`, `RESUME`, `CAPACITY`)

---

## License

Apache-2.0
