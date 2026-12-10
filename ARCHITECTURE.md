# FITMATE Hackathon Architecture

## Repository assessment

The current repository contains a dependency-free browser demo (`index.html`, `styles.css`, `app.js`) and a short README. It has no Angular workspace, Java build, API, database, migrations, tests, Docker configuration, authentication, or environment configuration. The existing dashboard is useful as a visual direction and clickable prototype; its sample events and localStorage state are not shared or authoritative. This architecture starts from that actual state and keeps the demo UI while introducing a minimal real backend in a staged migration.

## 1. High-level system architecture

```mermaid
flowchart LR
  U[Participants and organizers] -->|HTTPS / JSON| FE[Angular SPA]
  FE -->|REST /api| APP[Spring Boot modular monolith]
  APP --> SEC[Auth and authorization]
  APP --> PROF[Profiles and activities]
  APP --> EVT[Events and participation]
  APP --> NOTIF[Notifications]
  APP --> AI[AI adapter with deterministic fallback]
  APP --> GAM[Attendance and XP]
  APP --> MOD[Reports and blocks]
  SEC --> JPA[Spring Data JPA]
  PROF --> JPA
  EVT --> JPA
  NOTIF --> JPA
  AI --> JPA
  GAM --> JPA
  MOD --> JPA
  JPA --> DB[(PostgreSQL)]
  AI -. optional server-side key .-> OAI[OpenAI API]
  FE -. public venue map .-> OSM[OpenStreetMap tiles]
```

The browser owns presentation and form state. Spring owns identity, validation, permissions, capacity, participation state, attendance, and XP. PostgreSQL is the source of truth. Keep modules in one deployable Spring Boot process; no message broker or microservices for the demo. In-app notification rows are written in the same database transaction as the triggering workflow.

## 2. Component architecture

```mermaid
flowchart TB
  subgraph Browser[Angular browser]
    ROUTER[Router and auth guard] --> PAGES[Dashboard / Explore / Event / My activities]
    PAGES --> FORMS[Reactive forms and shared UI]
    PAGES --> API[Typed API services]
    API --> INT[JWT and error interceptors]
  end
  INT --> CTRL[REST controllers and request DTOs]
  CTRL --> SVC[Feature services / transaction boundary]
  SVC --> POLICY[Ownership, capacity, status and privacy rules]
  SVC --> REPO[Spring Data repositories]
  REPO --> PG[(PostgreSQL + Flyway)]
  SVC --> EXT[AI provider adapter (optional)]
  SVC --> MAP[OSM venue links / public map]
```

### Frontend organization

```text
src/app/
  core/{auth,guards,interceptors,api}
  shared/{models,components,validators}
  features/{dashboard,discover,events,my-activities,profile,notifications,ai}
  app.routes.ts
```

Use standalone Angular components and route-level lazy loading. Keep the existing visual system as the design reference. Use typed services for HTTP and reactive forms for create/edit/join flows. Provide loading, empty, and error states. Guest landing and sign-in/register routes remain public; activity actions require auth.

## 3. Backend package structure

```text
com.fitmate
  config/                 Security, CORS, OpenAPI
  auth/{controller,service,dto,jwt}
  user/{controller,service,entity,repository,dto}
  activity/{controller,service,entity,repository,dto}
  event/{controller,service,entity,repository,dto}
  participant/{controller,service,entity,repository,dto}
  notification/{controller,service,entity,repository,dto}
  gamification/{service,entity,repository,dto}
  ai/{controller,service,provider,dto}
  moderation/{controller,service,entity,repository,dto}
  common/{error,validation,web}
```

Controllers translate HTTP to DTO/service calls. Services own transactions and product rules. Repositories own persistence queries. Entities never leave the persistence boundary. Public response DTOs must omit email, phone, password hash, and exact/private location data.

## 4. Database ER diagram

```mermaid
erDiagram
  USERS ||--|| USER_PROFILES : has
  USERS ||--o{ EVENTS : organizes
  ACTIVITIES ||--o{ EVENTS : categorizes
  EVENTS ||--o{ EVENT_PARTICIPANTS : includes
  USERS ||--o{ EVENT_PARTICIPANTS : participates
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ USER_ACHIEVEMENTS : earns
  ACHIEVEMENTS ||--o{ USER_ACHIEVEMENTS : awarded
  USERS ||--o{ ACTIVITY_REPORTS : files
  EVENTS ||--o{ ACTIVITY_REPORTS : reported
  USERS ||--o{ USER_BLOCKS : blocks
  EVENTS ||--o{ EVENT_AUDIT_LOGS : records
  USERS ||--o{ EVENT_AUDIT_LOGS : acts
  USERS { uuid id PK
    string email UK
    string phone
    string password_hash
    string account_status
    timestamptz created_at }
  USER_PROFILES { uuid user_id PK,FK
    string display_name
    string profile_photo_url
    string bio
    jsonb interests
    string experience_level }
  ACTIVITIES { uuid id PK
    string name UK
    string category
    string description }
  EVENTS { uuid id PK
    uuid organizer_id FK
    uuid activity_id FK
    string title
    string venue_name
    string venue_address
    decimal latitude
    decimal longitude
    timestamptz starts_at
    timestamptz ends_at
    int capacity
    string join_mode
    string difficulty
    string status }
  EVENT_PARTICIPANTS { uuid id PK
    uuid event_id FK
    uuid user_id FK
    string status
    timestamptz requested_at
    timestamptz responded_at
    timestamptz joined_at }
  NOTIFICATIONS { uuid id PK
    uuid user_id FK
    uuid event_id FK
    string type
    jsonb payload
    timestamptz read_at }
  ACHIEVEMENTS { uuid id PK
    string code UK
    string name
    int xp_reward }
  USER_ACHIEVEMENTS { uuid user_id PK,FK
    uuid achievement_id PK,FK
    timestamptz earned_at }
  ACTIVITY_REPORTS { uuid id PK
    uuid reporter_id FK
    uuid event_id FK
    string reason
    string status }
  USER_BLOCKS { uuid blocker_id PK,FK
    uuid blocked_id PK,FK
    timestamptz created_at }
  EVENT_AUDIT_LOGS { uuid id PK
    uuid event_id FK
    uuid actor_id FK
    string action
    jsonb details
    timestamptz created_at }
```

Use PostgreSQL UUIDs, timestamptz, foreign keys, check constraints (`capacity > 0`, `ends_at > starts_at`), unique email, unique activity name, and unique `(event_id,user_id)`. Add indexes for event `(status, starts_at)`, `(activity_id, starts_at)`, `(organizer_id, starts_at)`, participant `(user_id,status)`, and notification `(user_id,read_at)`. Store interests as JSONB for MVP; keep core relationships normalized. Use Flyway seed migration for activities and a few clearly labelled demo events/users only in a development profile.

## 5. Event joining sequence

```mermaid
sequenceDiagram
  actor Member
  participant UI as Angular
  participant API as Spring EventService
  participant DB as PostgreSQL
  Member->>UI: Join event
  UI->>API: POST /api/events/{id}/join
  API->>DB: BEGIN; SELECT event FOR UPDATE
  API->>DB: Check status, owner, duplicate, mode
  alt Instant join
    API->>DB: Count CONFIRMED; check capacity
    API->>DB: Insert CONFIRMED participant
  else Approval required
    API->>DB: Insert PENDING participant (no seat reserved)
    API->>DB: Insert organizer notification
  end
  API->>DB: COMMIT
  API-->>UI: Participant state and current count
  UI-->>Member: Show confirmed or pending state
  Note over API,DB: Approval locks the same event row and rechecks capacity before confirming.
```

Every capacity-changing operation (`join`, `approve`, `leave`, `cancel`) is transactional and locks the event row using a pessimistic write lock. Count confirmed participants while holding the lock, then change status. Leaving a confirmed seat promotes the oldest pending request if one exists (confirmed immediately under approval workflow, with notification); otherwise the seat becomes available. Unique `(event_id,user_id)` prevents duplicate rows. The organizer is not implicitly counted as a participant in v1; capacity means attendee seats. Organizer attendance is recorded separately only if the product later needs it.

## 6. AI integration flow

```mermaid
flowchart LR
  U[User natural language] --> FE[Angular AI form]
  FE --> API[POST /api/ai/match or /event-draft]
  API --> AI[AI service: bounded JSON schema output]
  AI -->|key configured| OAI[OpenAI server API]
  AI -->|timeout / unavailable| FALL[Deterministic keyword + filter fallback]
  OAI --> PARSE[Parse and validate DTO]
  FALL --> PARSE
  PARSE --> MATCH[Match: query actual published events]
  MATCH --> RES[Existing event recommendations]
  PARSE --> DRAFT[Event draft only]
  DRAFT --> REVIEW[User edits and confirms]
  REVIEW --> EVT[Normal event create/publish API]
```

Never let the model publish or create database events directly. Keep the key in backend environment only, set a short timeout, validate output with Bean Validation, and gracefully fall back. Matching results are always fetched from the event repository; the model only extracts filters. If no API key exists, keyword parsing and normal filters remain available.

## 7. API architecture

Base path `/api`; JSON DTOs; UUID path identifiers; ISO-8601 timestamps; page/size/sort on collection routes. Error format: `{ "code": "CAPACITY_REACHED", "message": "...", "fieldErrors": [] }`.

| Area | Endpoints | Access |
|---|---|---|
| Auth | `POST /auth/register`, `/auth/login`, `/auth/logout` | Public for register/login; authenticated logout |
| Profile | `GET/PUT /users/me`, `GET /users/{id}` | Self update; public-safe profile read |
| Activities | `GET /activities`, `GET /activities/{id}` | Authenticated read |
| Events | `POST /events`, `GET /events`, `GET /events/{id}`, `PUT /events/{id}`, `POST /events/{id}/publish`, `/cancel` | Authenticated; organizer owns mutations |
| Participation | `POST /events/{id}/join`, `/leave`; `GET /events/{id}/participants`; `POST /events/{id}/requests/{userId}/approve` or `/reject` | Authenticated; organizer-only roster/decisions |
| History | `GET /users/me/events`, `/users/me/achievements` | Self |
| Notifications | `GET /notifications`, `POST /notifications/{id}/read` | Self |
| AI | `POST /ai/match`, `/ai/event-draft` | Authenticated; rate-limited |
| Moderation | `POST /reports` | Authenticated |

Use 201 for creation, 200 for reads/updates, 204 for logout where appropriate, 400 validation, 401 unauthenticated, 403 forbidden, 404 missing/hidden resource, 409 duplicate/capacity/state conflict, and 429 for AI rate limit. Return minimal paginated event cards and a detail DTO; never leak contact data.

## 8. Deployment architecture

```mermaid
flowchart LR
  DEV[Developer laptop] --> DC[Docker Compose]
  DC --> WEB[Angular static build + Nginx]
  DC --> API[Spring Boot container]
  DC --> PG[(PostgreSQL volume)]
  WEB -->|/api reverse proxy| API
  API --> PG
  API -. optional outbound HTTPS .-> OAI[OpenAI]
  WEB -. public tile requests .-> OSM[OpenStreetMap]
```

For hackathon local demo, Compose starts PostgreSQL, API, and frontend. Mount a named database volume; Flyway migrates at API startup. Use `.env.example` for non-secret variable names and `.env` ignored by Git for local values. API key is optional. Frontend can be served by Nginx with `/api` proxied to the backend. A single small VM/container host is sufficient for a live demo; terminate TLS at the host proxy. No Kubernetes, Redis, or queue is required.

## 9. Technology choices

- **Angular + TypeScript:** requested stack, typed HTTP and reactive form validation suit a multi-step event workflow.
- **Spring Boot modular monolith:** requested Java ecosystem with easy local debugging and one deployment unit.
- **PostgreSQL + Flyway:** robust transactions and schema constraints are essential for capacity; repeatable migrations make demo reset predictable.
- **JWT access token:** stateless API authentication for SPA; short-lived token, store safely (prefer HttpOnly cookie when deployment setup supports it; otherwise in-memory storage, not localStorage). Logout clears client state; refresh-token complexity is out of initial demo scope.
- **OpenStreetMap:** public venue context without collecting participant live location; map can be a venue link/embed if tile integration is too costly.
- **Optional OpenAI:** isolated provider adapter plus deterministic fallback so the demo works without credentials/network.
- **Docker Compose:** one command to start dependencies and app; avoid orchestration overhead.

## 10. Hackathon implementation roadmap

1. **Foundation (first):** create Angular and Spring projects, Compose/Postgres, Flyway, seeded activities, health endpoint, error format.
2. **Core demo flow:** registration/login/profile; create/publish event; explore/filter/detail; instant join; approval request and organizer decision; leave; my activities. Add row locking and unique constraint before demo data.
3. **Demo quality:** responsive design aligned to current dashboard, two seeded accounts, explicit loading/empty/error states, organizer management, public venue map link, README reset/demo instructions.
4. **Differentiators if time remains:** AI draft/match with deterministic fallback; notifications; attendance marking and XP/first achievement; reports.
5. **Release checks:** test concurrent last-seat joins and approval recheck, permissions, duplicate prevention, past event validation, container startup, and no secrets in frontend.

**Demo story:** Samira signs in, discovers a beginner badminton event, requests approval, and sees pending state. Organizer approves; another event demonstrates instant join and last-seat enforcement. Both users see their upcoming activity. Organizer marks attendance after the meetup; only attended members receive XP. AI generates a draft that Samira reviews before creating the event.

## MVP boundaries

Prioritize auth, event lifecycle, participation, approval, capacity correctness, and history. Use simple seeded activity categories and browser-friendly public venue locations. Defer continuous location, payments, chat, email, file uploads, advanced moderation tooling, streak computation, and production refresh-token rotation. Don't present local-only browser state as synchronized or secure functionality.
