# FITMATE

**New city. New people. Same game.**

**Live demo:** [https://fitmate-frontend-wnxp.onrender.com](https://fitmate-frontend-wnxp.onrender.com)

Moved to a new city for work and don't know anyone? It's Sunday, you're bored, and you feel like playing cricket. Or maybe you love badminton, but you'd rather play with people at your level than join a beginner game.

That's what **FITMATE** is for.

FITMATE helps you find people to play and stay active with, wherever you are. Host the activity you want, or discover one someone else has organized. From a casual evening walk to a competitive badminton session, make a plan, find your people, and get moving.

> **Your city is new. Your next game doesn't have to be a solo one.**

## The idea

Finding people to play with shouldn't be the hardest part of playing.

- **Just moved somewhere new?** Find nearby people who are up for a game, a run, a ride, or a walk.
- **Bored on a random Sunday?** Create a cricket meetup and see who wants to join.
- **Serious about your sport?** Set the expected experience level for your activity so people know whether it's beginner-friendly, intermediate, or advanced.
- **Want to organize, not just browse?** Host an activity, choose the place and time, set the capacity, and decide whether people can join instantly or need your approval.
- **Found something you like?** Join instantly or send a request when the host wants to review participants.

FITMATE is built around a simple idea: **anyone can host, anyone can discover, and the right people can find each other.**

## What you can do

### Discover activities
- Browse activities and search by activity or place.
- Filter by activity type and participation status.
- Explore activities in list or map view.
- Find activities within a nearby radius when you share your location.

### Host your own plan
- Create activities such as running, walking, cycling, football, badminton, gym, yoga, and more.
- Choose a date, time, location, and participant capacity.
- Set an experience level to communicate who the activity is intended for.
- Choose instant joining or approval-based requests.
- Create either a single-location activity or a route with start and finish points.

### Join and manage participation
- Join open activities or request to join approval-based activities.
- View activity details and participant information.
- Leave an activity or cancel a pending request.
- If you're the organizer, review incoming requests and approve or decline them.

### Plan routes
- Search for places and select start and finish points.
- Preview walking, running, and cycling routes.
- View route distance and estimated duration.
- Fine-tune locations on the map.

## How it works

1. **Sign in** or create an account.
2. **Explore** activities around you, or create your own.
3. **Choose your game** — check the activity, location, time, and experience level.
4. **Join or request** to join, depending on the host's settings.
5. **Meet up and play.**

Whether you're looking for a casual game or organizing a more focused session, FITMATE makes it easier to turn "Anyone up for a game?" into an actual plan.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Angular, TypeScript |
| Maps | Leaflet, OpenStreetMap |
| Backend | Java, Spring Boot, Spring Security |
| Database | PostgreSQL |
| Database migrations | Flyway |
| Local development | Docker Compose, Nginx |

## Run locally

Requirements: Docker Desktop running its Linux engine, an internet connection for map/location services, and free ports 4200, 8080, and 5432.

From the repository root:

```powershell
docker compose up --build
```

Open [http://localhost:4200](http://localhost:4200). Docker Compose starts the Angular/Nginx frontend, Spring Boot API, and PostgreSQL database. The frontend proxies `/api` requests to the API. Stop with `Ctrl+C` or:

```powershell
docker compose down
```

The database is stored in a named Docker volume. To reset all local users and activities:

```powershell
docker compose down -v
docker compose up --build
```

**Warning:** `docker compose down -v` deletes the local database volume and its data.

## Demo accounts

- `alex@fitmate.local`
- `sam@fitmate.local`
- Password for both: `FitmateDemo2026!`

You can also register an account. Suggested demo flow:

1. Sign in as Sam and request to join an approval-required activity.
2. Sign in as Alex and review the incoming request.
3. Create a point activity by choosing one place, or a route activity by selecting start and finish locations.
4. Explore activities in list or map view.

**Security note:** This is a hackathon/MVP project, not a production-ready service. The current implementation stores passwords as plain text and compares them directly. Use only the demo credentials or throwaway local accounts; never use a real or reused password. Authentication uses server-side sessions with an HttpOnly cookie and CSRF protection; the app does not use JWT. Sessions are held in the API process, so you may need to sign in again after an API restart.

## Location, routing, and map providers

- [Photon](https://photon.komoot.io/) provides place search suggestions and reverse geocoding. Search results are biased toward Kochi.
- [OSRM](https://project-osrm.org/) provides route geometry and estimates for walking and cycling profiles. If routing is unavailable, the preview falls back to a straight-line distance and estimated duration; this is approximate, not a road/path route.
- [OpenStreetMap](https://www.openstreetmap.org/) supplies map tiles. Map tiles require network access and include OpenStreetMap attribution.
- Browser geolocation requires user permission and a supported secure browser context. Localhost is generally treated as secure.

These are public services; their availability, response quality, and usage limits are outside this project's control.

## Deployment

The repository includes `render.yaml` for the PostgreSQL database and Spring Boot API, and `frontend/vercel.json` for the Angular static site and same-origin `/api` proxy.

1. In Render, choose **New → Blueprint**, connect this repository, and apply the `render.yaml` plan.
2. Wait for the API service to finish deploying and copy its public URL.
3. In Vercel, import the repository and set the **Root Directory** to `frontend`.
4. Use `npm run build` as the Build Command. Confirm the output directory matches the Angular build configuration in the repository.
5. If Render assigns a different API hostname, update the destination in `frontend/vercel.json` and redeploy.
6. Verify registration/login, profile saving, activity creation, and joining.

Free Render web services may sleep after inactivity, so the first request after a quiet period can take about a minute. Free Render PostgreSQL databases have plan-specific retention limits; check the current Render plan before relying on the database for persistent data.

## Development

For frontend development outside Docker, start the API and database first, then run from `frontend/`:

```powershell
npm install
npm start
```

The Angular development server proxies API requests to `http://localhost:8080`. Build with:

```powershell
npm run build
```

The backend container builds with Maven. With Java and Maven installed, run `mvn package` from `backend/`.

## Current scope and limitations

FITMATE is an evolving MVP. The current implementation focuses on activity discovery, hosting, joining, organizer approval, profiles, and location/route planning.

Not yet included:
- In-app chat or direct messaging.
- Notifications and activity reminders.
- Email verification and password reset.
- Event editing and cancellation workflows.
- Production-grade password hashing and managed session storage.
- Identity or skill verification for experience levels.

An experience level is currently an organizer-provided expectation for an activity; it is not a verified ranking or a guarantee that participants have a particular skill level. Hosts should communicate expectations clearly.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the broader system proposal. This README focuses on the product idea and the current implementation.
