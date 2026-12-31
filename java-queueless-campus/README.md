# QueueLess Campus — Full-Stack Java Edition

A complete **end-to-end full-stack web application** built with standard enterprise web technologies:

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (mobile-first responsive UI with sticky bottom nav, full-screen QR pass modal, toast alerts, SVG Campus Map, Canteen Lanes, Compare Waits, Productivity Suggestions, and Admin Desk Controls)
- **Backend**: **Java 17 + Spring Boot 3** REST API, scheduled background queue progression, wait-time prediction engine, and ZXing vector SVG QR code generator
- **Database**: **SQL (H2 embedded persistent database)** via **Spring JDBC** with normalized schema (`src/main/resources/schema.sql`) and strictly parameterized queries — ready to switch directly to **PostgreSQL** or **MySQL**
- **Transport & Security**: **HTTP / HTTPS (TLS)** profile (`application-https.properties`) and standard security response headers (`WebSecurityHeadersFilter`)

## Project Structure

```text
java-queueless-campus/
├── pom.xml
├── README.md
└── src/main/
    ├── java/com/queueless/campus/
    │   ├── QueueLessCampusApplication.java
    │   ├── config/WebSecurityHeadersFilter.java
    │   ├── controller/QueueApiController.java
    │   ├── model/        (CampusService, DeskState, QueueTicket, Enums, Models)
    │   ├── repository/CampusDatabaseRepository.java
    │   └── service/      (AiPredictionEngine, CampusDataSeed, QrCodeService, QueueManagementService)
    └── resources/
        ├── application.properties
        ├── application-https.properties
        ├── schema.sql
        └── static/       (index.html, styles.css, app.js)
```

## Database Tables (`schema.sql`)

- `campus_services` — live queue counts, open counters, service pace, served & no-show totals
- `service_desks` — per-counter serving ticket and pause state/reason (`FOREIGN KEY` to `campus_services`)
- `queue_tickets` — active virtual queue tickets with issued timestamps and lane types
- `notifications` — persistent alert history
- `user_preferences` — 5-minute alert toggle, chime preference, and preferred canteen lane
- `daily_analytics` — append-only log of joins, leaves, served students, no-shows, pauses, resumes, and capacity changes

## Prerequisites

- **Java 17+**
- **Apache Maven 3.8+**

## Run Locally (HTTP)

```bash
cd java-queueless-campus
mvn spring-boot:run
```

- Web app: **http://localhost:8080**
- SQL database console (H2): **http://localhost:8080/h2-console**
  - JDBC URL: `jdbc:h2:file:./data/queueless-db`
  - Username: `sa` (blank password)

## Run Locally with HTTPS (TLS)

1. Generate a local PKCS12 certificate:

```bash
keytool -genkeypair -alias queueless -keyalg RSA -keysize 2048 \
  -storetype PKCS12 -keystore keystore.p12 -validity 365
```

2. Start Spring Boot with the `https` profile:

```bash
SSL_KEYSTORE_PASSWORD=yourpassword mvn spring-boot:run -Dspring-boot.run.profiles=https
```

- Secure web app: **https://localhost:8443**

## Switch to PostgreSQL in Production

1. Uncomment the `postgresql` dependency in `pom.xml`.
2. Update the datasource properties in `src/main/resources/application.properties` with your PostgreSQL URL, username, and password environment variable.

## REST API Endpoints

- `GET /api/state` — Full campus snapshot
- `POST /api/tickets` — Join a virtual queue (`{ serviceId, label?, laneType? }`)
- `DELETE /api/tickets/{ticketId}` — Leave a virtual queue
- `GET /api/tickets/{ticketId}/qr.svg` — Server-generated ZXing SVG QR pass
- `PUT /api/preferences` — Save notification & chime toggles
- `PUT /api/canteen/lane` — Save preferred canteen lane
- `POST /api/notifications/read-all` · `DELETE /api/notifications`
- `POST /api/admin/services/{serviceId}/advance` — Call next student
- `POST /api/admin/services/{serviceId}/desks/{deskNumber}/no-show` — Record no-show & advance
- `POST /api/admin/services/{serviceId}/desks/{deskNumber}/pause` — Pause desk with reason
- `POST /api/admin/services/{serviceId}/desks/{deskNumber}/resume` — Resume paused desk
- `PUT /api/admin/services/{serviceId}/capacity` — Adjust counter count / service pace
- `POST /api/admin/capacity-plan` — Calculate projected wait reduction
- `GET /api/analytics/bottlenecks` — Campus bottleneck metrics
