# FITMATE

<p align="center">
  <strong>New city. New people. Same game.</strong>
  <br />
  Find your people. Make a plan. Get moving.
  <br /><br />
  <a href="https://fitmate-frontend-wnxp.onrender.com">
    <img src="https://img.shields.io/badge/Live%20Demo-Open%20FITMATE-242321?style=for-the-badge&logo=render&logoColor=white" alt="Open live FITMATE demo" />
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Angular-Frontend-DD0031?style=flat-square&logo=angular&logoColor=white" alt="Angular" />
  <img src="https://img.shields.io/badge/TypeScript-Language-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Java-Spring%20Boot-6DB33F?style=flat-square&logo=springboot&logoColor=white" alt="Spring Boot" />
  <img src="https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Maps-Leaflet-199900?style=flat-square&logo=leaflet&logoColor=white" alt="Leaflet" />
</p>

---

## The idea

Moving to a new city can make even a simple game of cricket feel difficult to organize. Maybe you're free on a Sunday and want to play. Maybe you're into badminton but want to find players around your level.

**FITMATE helps people discover, host, and join local sports and fitness activities.**

Host the activity you want, or find something happening nearby. Set the time, place, capacity, and expected experience level. Turn *"Anyone up for a game?"* into an actual plan.

> Your city is new. Your next game doesn't have to be a solo one.

## Demo video

Watch the FITMATE walkthrough: **[▶ View FITMATE demo](https://github.com/rohan-K210/Fitmate/blob/main/FITMATE-Demo.mp4)**

<p align="center">
  <a href="https://github.com/rohan-K210/Fitmate/blob/main/FITMATE-Demo.mp4">
    <img src="https://raw.githubusercontent.com/rohan-K210/Fitmate/main/FITMATE-Thumbnail-Single-Window-Backup.jpg" alt="Watch the FITMATE demo video" width="100%" />
  </a>
  <br />
  <sub>Click the preview image to watch the demo.</sub>
</p>

## Application preview

<p align="center">
  <strong>Profile setup</strong>
  <br />
  <img src="https://raw.githubusercontent.com/rohan-K210/Fitmate/main/ChatGPT%20Image%20Dec%2011%2C%202026%2C%2005_18_13%20AM.webp" alt="FITMATE profile setup screen" width="48%" />
</p>

<p align="center">
  <strong>Explore dashboard</strong>
  <br />
  <img src="https://raw.githubusercontent.com/rohan-K210/Fitmate/main/FITMATE-Thumbnail-Single-Window-Backup.jpg" alt="FITMATE explore activities dashboard" width="100%" />
</p>

## Explore FITMATE

| Discover | Host | Join |
| --- | --- | --- |
| Browse activities, search by activity or place, and explore in list or map view. | Create a meetup with a location, schedule, participant limit, and experience level. | Join instantly or request approval when the organizer wants to review participants. |

### Find an activity that fits

- Browse activities and filter by activity type and participation status.
- Explore activities on an interactive map.
- Find nearby activities when you choose to share your location.
- See the activity's time, place, capacity, and expected experience level.

### Host your own plan

- Create activities such as running, walking, cycling, football, badminton, gym, yoga, and more.
- Choose a date, time, location, and participant capacity.
- Set an experience level: beginner, intermediate, or advanced.
- Allow instant joining or require approval.
- Create a single-location activity or plan a route with start and finish points.

### Manage participation

- Join open activities or request to join approval-based activities.
- View activity details and participant information.
- Leave an activity or cancel a pending request.
- Organizers can review, approve, or decline incoming requests.

### Plan routes

- Search for places and select start and finish points.
- Preview walking, running, and cycling routes.
- View route distance and estimated duration.
- Adjust locations directly on the map.

## How it works

1. **Sign in** or create an account.
2. **Explore** activities nearby, or host your own.
3. **Check the details** — activity, location, time, and experience level.
4. **Join or request** to join, depending on the organizer's settings.
5. **Meet up and play.**

## Technology

| Part | Stack |
| --- | --- |
| Frontend | Angular, TypeScript |
| Backend | Java, Spring Boot, Spring Security |
| Database | PostgreSQL |
| Database migrations | Flyway |
| Maps | Leaflet, OpenStreetMap |
| Local development | Docker Compose, Nginx |

## Run locally

### Requirements

- Docker Desktop running its Linux engine.
- Internet access for map and location services.
- Ports `4200`, `8080`, and `5432` available.

### Start the application

Run this from the repository root:

```powershell
docker compose up --build
```

Open **http://localhost:4200**.

Docker Compose starts the Angular/Nginx frontend, Spring Boot API, and PostgreSQL database. The frontend proxies `/api` requests to the API.

To stop the application:

```powershell
docker compose down
```

### Reset local data

The database is stored in a named Docker volume. To remove the local database and start fresh:

```powershell
docker compose down -v
docker compose up --build
```

> **Warning:** `docker compose down -v` permanently deletes the local database volume and its data.

## Demo accounts

| Email | Password |
| --- | --- |
| `alex@fitmate.local` | `FitmateDemo2026!` |
| `sam@fitmate.local` | `FitmateDemo2026!` |

You can also register a new account.

**Suggested demo flow**

1. Sign in as Sam and request to join an approval-required activity.
2. Sign in as Alex and review the incoming request.
3. Create a point activity by choosing one place, or a route activity by selecting start and finish locations.
4. Explore activities in list or map view.

> **Important security notice**
>
> FITMATE is a hackathon/MVP project and is not production-ready. The current implementation stores passwords as plain text and compares them directly. Use only the demo credentials or throwaway local accounts. Never use a real or reused password.
>
> Authentication uses server-side sessions with an HttpOnly cookie and CSRF protection; the app does not use JWT. Sessions are held in the API process, so you may need to sign in again after an API restart.

## Maps and external services

- [Photon](https://photon.komoot.io/) provides place-search suggestions and reverse geocoding. Search results are currently biased toward Kochi.
- [OSRM](https://project-osrm.org/) provides route geometry and estimates for walking and cycling profiles. If routing is unavailable, the preview falls back to straight-line distance and estimated duration; this is approximate, not a road/path route.
- [OpenStreetMap](https://www.openstreetmap.org/) supplies map tiles. Map tiles require network access and include OpenStreetMap attribution.
- Browser geolocation requires user permission and a supported secure browser context. Localhost is generally treated as secure.

These are public services; their availability, response quality, and usage limits are outside this project's control.

## Deployment

The live frontend is hosted on Render:

**[https://fitmate-frontend-wnxp.onrender.com](https://fitmate-frontend-wnxp.onrender.com)**

The Spring Boot API is deployed separately on Render. The repository also includes `render.yaml` for the PostgreSQL database and API deployment configuration. For the current live environment, use the service settings configured in the Render dashboard.

Free Render web services may sleep after inactivity, so the first request after a quiet period can take about a minute. Free Render PostgreSQL databases have plan-specific retention limits; check the current Render plan before relying on the database for persistent data.

## Development

For frontend development outside Docker, start the API and database first, then run from `frontend/`:

```powershell
npm install
npm start
```

The Angular development server proxies API requests to `http://localhost:8080`.

Build the frontend with:

```powershell
npm run build
```

The backend container builds with Maven. With Java and Maven installed, run `mvn package` from `backend/`.

## Current scope

FITMATE is an evolving MVP. The current implementation focuses on activity discovery, hosting, joining, organizer approval, profiles, and location/route planning.

Not yet included:

- In-app chat or direct messaging.
- Notifications and activity reminders.
- Email verification and password reset.
- Event editing and cancellation workflows.
- Production-grade password hashing and managed session storage.
- Identity or skill verification for experience levels.

An experience level is currently an organizer-provided expectation for an activity. It is not a verified ranking or a guarantee that participants have a particular skill level. Hosts should communicate expectations clearly.

## Project documentation

See [ARCHITECTURE.md](ARCHITECTURE.md) for the broader system proposal.

---

<p align="center">
  <strong>FITMATE</strong><br />
  <sub>Find your people. Play your game.</sub>
</p>
