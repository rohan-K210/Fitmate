# FITMATE event API

Java 21 / Spring Boot / PostgreSQL. From this directory: `docker compose up --build`.

Authentication uses BCrypt password hashes and Spring Security server sessions (`HttpOnly` `JSESSIONID`); JWT is not used. Development demo accounts: `alex@fitmate.local` and `sam@fitmate.local`, both password `FitmateDemo2026!`.

Browser flow: call `GET /api/auth/csrf` before POST requests. Spring sets the `XSRF-TOKEN` cookie; Angular's default XSRF support sends it as `X-XSRF-TOKEN`. Auth routes are `POST /api/auth/register` (`displayName`, `email`, `password`), `POST /api/auth/login` (`email`, `password`), `GET /api/auth/me`, and `POST /api/auth/logout`. Register/login return `{ id, email, displayName }` and establish the session.

## Routes

- `GET /api/events` list events and caller status
- `POST /api/events` create `{ "title", "activity", "venue", "startsAt", "capacity", "joinMode": "INSTANT|APPROVAL", "description" }`
- `POST /api/events/{id}/join`, `POST /api/events/{id}/leave`
- `GET /api/events/{id}/requests` (organizer)
- `POST /api/events/{id}/requests/{userId}/approve|reject` (organizer)
- `GET /api/events/mine`

Join/approval lock the event row in a transaction; confirmed count is checked under that lock. Pending requests do not reserve seats. The unique event/user primary key prevents duplicate participation rows.

Every event endpoint requires an authenticated session. The server resolves the authenticated email to its database user ID; `X-Demo-User` is no longer accepted as identity.

Build locally: `mvn package`.
