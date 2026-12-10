# FITMATE

**Find your people. Make plans. Get moving.** FITMATE helps people discover local fitness activities, organize meetups, and join with friends or new people.

## Run locally

Requirements: Docker Desktop running its Linux engine, an internet connection for map/location services, and free ports 4200, 8080, and 5432.

From the repository root:

```powershell
docker compose up --build
```

Open [http://localhost:4200](http://localhost:4200). Docker Compose starts the Angular/Nginx frontend, Spring Boot API, and PostgreSQL database. The frontend proxies `/api` requests to the API. Stop with `Ctrl+C` or `docker compose down`.

The database is stored in a named Docker volume. To reset all local users and activities, run:

```powershell
docker compose down -v
docker compose up --build
```

## Deploy (Vercel + Render)

The repository includes `render.yaml` for the PostgreSQL database and Spring Boot API, and `frontend/vercel.json` for the Angular static site and same-origin `/api` proxy. Push these files to GitHub before deploying.

1. In Render, choose **New → Blueprint**, connect this repository, and apply the `render.yaml` plan. This creates the `fitmate-db` PostgreSQL database and `fitmate-api` web service on Free plans.
2. Wait for `fitmate-api` to finish deploying. In the Render service page, copy its public URL, for example `https://fitmate-api.onrender.com`.
3. In Vercel, import this repository. Set the **Root Directory** to `frontend`; use `npm run build` as the Build Command and `dist/fitmate/browser` as the Output Directory.
4. The Vercel `/api` rewrite targets `https://fitmate-api.onrender.com`. If Render assigns a different hostname, update that destination in `frontend/vercel.json` and push the change so Vercel redeploys.
5. Open the Vercel URL and verify signup/login, profile saving, event creation, and joining. The frontend proxies `/api` through Vercel to Render, keeping session and CSRF cookies same-origin.

Free Render web services sleep after inactivity, so the first request after a quiet period can take about a minute. Free Render Postgres expires after 30 days; upgrade it before then to retain the data. The API currently uses in-memory sessions; signing in again may be necessary after an API restart.

The first command deletes the database volume. On API startup, Flyway applies any migrations not yet recorded in that database, including `V3__event_location_and_route_fields.sql` for existing V1/V2 installations. V3 also seeds sample Kochi activities. No Photon, OSRM, or OpenStreetMap API key is required. Compose defaults and the values in `.env.example` are for local development only.

## Demo accounts

- `alex@fitmate.local`
- `sam@fitmate.local`
- Password for both: `FitmateDemo2026!`

You can also register an account. This hackathon MVP currently stores passwords as plain text and compares them directly; do not reuse a real password or treat this setup as production-ready. Sign-in uses server-side sessions with an HttpOnly cookie and CSRF protection; the app does not use JWT. Sessions are held in the API process, so you may need to sign in again after an API restart.

Suggested demo: sign in as Sam, request to join an approval-required activity, then sign in as Alex to review the request. Create a point activity by choosing one place, or a route activity by selecting start and finish locations. Explore activities in list or map view.

## Implemented features

- Browse and search activities, filter by activity and participation status, and switch between list and map views.
- Create point activities at one location and route activities with start and end locations. Choose activity type, date/time, capacity, experience level, and instant join or organizer approval.
- Search location suggestions with Photon, use the browser’s current location, preview selected locations on a Leaflet map, and drag the marker to fine-tune coordinates.
- Preview walking/running and cycling routes with distance and estimated duration. OSRM road routes are used when available; a straight-line distance and estimated duration are shown if routing fails.
- View activity details and participants, join instantly, request approval, leave, and let organizers approve or reject requests.
- Persist event location, route, activity type, level, and participation information in PostgreSQL. The API validates point/route coordinates and returns these fields with event data.
- Authenticate with email/password; the responsive Angular interface includes form validation and loading, empty, and error states. Password handling is intentionally MVP-only and must be upgraded before real public use.

## Location, routing, and map providers

- [Photon](https://photon.komoot.io/) provides search suggestions and reverse geocoding. Search results are biased toward Kochi. It is a public service and requires network access; no key is needed.
- [OSRM](https://project-osrm.org/) provides route geometry and route estimates for `foot` and `bike` profiles. If the public routing service is unavailable or returns no route, FITMATE uses a straight line between the selected endpoints and estimates duration from distance. Route creation remains available.
- [OpenStreetMap](https://www.openstreetmap.org/) supplies map tiles in location pickers, route previews, and the activity map. Tiles require network access and include OpenStreetMap attribution.

These are public services; availability, response quality, and usage limits are outside the project’s control. Browser geolocation also requires the user’s permission and a supported secure browser context (localhost is generally treated as secure).

## Stack and developer commands

- Angular 20, TypeScript, Leaflet
- Spring Boot, Java 21, Spring Security sessions
- PostgreSQL 16 and Flyway
- Docker Compose and Nginx

For frontend development outside Docker, start the API and database first, then run from `frontend/`:

```powershell
npm install
npm start
```

The Angular dev server proxies API calls to `http://localhost:8080`. Build with `npm run build`. The backend container builds with Maven; with Java 21 and Maven installed, run `mvn package` from `backend/`.

## Known limitations

- Photon, OSRM, and OpenStreetMap use public endpoints; FITMATE has no hosted provider proxy or service-level availability guarantee.
- If OSRM is unavailable, the route preview is explicitly approximate: it uses a straight line, not a road/path network. The estimated duration is a simple speed-based estimate.
- Demo accounts and sample activities are intended for local presentations. There is no email verification, password reset, event editing/cancellation, reminders, chat, or production session-store configuration.
- Compose credentials are development defaults. Passwords are currently plain text for this MVP. Do not store real user credentials or reuse passwords on a public demo.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the original broader system proposal; this README describes the current implementation.
