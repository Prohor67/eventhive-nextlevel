# 🎉 EventHive — Event & Ticket Booking API

> ⚗️ **Project SENKU** · built step by step, verified at every stage. *Ten billion percent operational.*
> Crafted by **Md. Sybeen Abrar Prohor**

EventHive is a modular backend for community events. Organizers publish and manage events with seat-count inventory, and attendees browse, search, book and cancel tickets. Prices are calculated automatically and seats are protected against overbooking.

| | |
|---|---|
| 🌐 **Live API** | `https://<your-service>.onrender.com` ← *replace after deploying* |
| 🎥 **Interview video** | `<paste your video link here>` |
| 🗄️ **Database** | PostgreSQL on NeonDB |
| 📦 **Base path** | `/api/v1` |

---

## 🧪 Tech Stack

| Layer | Choice |
|---|---|
| Runtime | Node.js 22 LTS |
| Language | TypeScript (`strict: true`) |
| Framework | Express 5 |
| Database | PostgreSQL via native `pg` Pool, **raw parameterized SQL only (no ORM)** |
| Auth | `jsonwebtoken` (JWT) + `bcrypt` (10 salt rounds, clamped to 8–12) |
| Validation | Zod, through custom `validateBody` middleware |
| Errors | Centralized error middleware with a custom `AppError` class |

## 🏗️ Architecture

Feature-based modules, layered **route → controller → service → repository**.

```
├── README.md
├── package.json
├── tsconfig.json
├── render.yaml                 # one-click Render blueprint
├── .env.example
├── database/
│   └── schema.sql              # same SQL the server runs on boot
└── src/
    ├── app.ts                  # Express assembly
    ├── server.ts               # boot: DB check → schema → listen
    ├── config/
    │   ├── db.ts               # pg Pool + withTransaction()
    │   └── env.ts              # validated environment variables
    ├── db/
    │   ├── schema.ts           # tables, CHECK/UNIQUE/FK, updated_at triggers
    │   └── init.ts             # idempotent schema bootstrap
    ├── middleware/
    │   ├── auth.middleware.ts  # JWT (Bearer or raw) + role guard
    │   ├── validate.middleware.ts
    │   └── error.middleware.ts
    ├── types/
    │   ├── auth.types.ts
    │   └── express.d.ts        # adds req.user to Express' Request
    ├── utils/
    │   ├── AppError.ts
    │   ├── sendResponse.ts
    │   ├── parseId.ts
    │   ├── jwt.ts
    │   └── senku.ts            # ⚗️ signature layer: banner, logger, header
    └── modules/
        ├── auth/     (route · controller · service · repository · validation · interface)
        ├── event/    (route · controller · service · repository · validation · interface)
        └── booking/  (route · controller · service · repository · validation · interface)
```

### Engineering notes

- **No SQL injection.** Every query uses `$1, $2, …` placeholders. The dynamic `PATCH /events/:id` builds its `SET` clause from a hard-coded column whitelist, and the values stay parameterized.
- **No overbooking.** Booking, cancelling, updating and deleting run inside a transaction that locks the event row (`SELECT … FOR UPDATE`).
- **Exact money math.** `total_price = price × tickets_booked` is computed inside PostgreSQL `NUMERIC`, so there is no floating-point drift.
- **Integrity in the database too.** `CHECK` (roles, statuses, `total_seats > 0`, `0 ≤ available_seats ≤ total_seats`, `price ≥ 0`), `UNIQUE(email)`, `NOT NULL`, and foreign keys with `ON DELETE CASCADE`.
- **Automatic timestamps.** A `BEFORE UPDATE` trigger refreshes `updated_at` on every table.
- **Self-migrating.** The schema is idempotent and applied on every boot, so a fresh Neon database works on the first deploy.

---

## 🚀 Getting Started (local)

**Prerequisites:** Node.js 22+, and a PostgreSQL database (local or Neon).

```bash
git clone <your-repo-url> eventhive && cd eventhive
npm install
cp .env.example .env          # then fill in the values
npm run dev                   # starts with tsx watch on PORT (default 5000)
```

Tables are created automatically on startup. To create them without starting the server, run `npm run db:init`, or paste `database/schema.sql` into the Neon SQL editor.

| Script | Purpose |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Compile TypeScript into `dist/` |
| `npm start` | Run the compiled server |
| `npm run typecheck` | Strict type check, no emit |
| `npm run db:init` | Apply the schema only |

## 🔐 Environment Variables (`.env.example`)

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
PORT=5000
BCRYPT_SALT_ROUNDS=10   # optional, clamped to 8–12
```

---

## ☁️ Deployment (Render + NeonDB)

**1. Database (NeonDB)**
1. Create a project at [neon.tech](https://neon.tech).
2. Copy the **connection string** (it ends with `?sslmode=require`). This is your `DATABASE_URL`.

**2. Backend (Render)**
1. Push this repo to GitHub.
2. In Render, choose **New → Blueprint**, select the repo, and Render reads `render.yaml`.
   *Or create it manually:* **New → Web Service**, Build `npm install && npm run build`, Start `npm start`.
3. Set the environment variables: `DATABASE_URL` (from Neon) and `JWT_SECRET` (a long random string; the blueprint can generate one). Also set `JWT_EXPIRES_IN=7d`. Render sets `PORT` itself.
4. Deploy. Open the service URL: `GET /` should return `"EventHive API is running. Ten billion percent operational."`
5. Put that URL in the **Live API** row at the top of this README.

> The Render free tier sleeps after inactivity, so the first request can take around 30–50 s.

---

## 📚 API Reference

**Base URL:** `https://<your-service>.onrender.com/api/v1`

**Auth header for protected routes.** Both forms are accepted:
```
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```
The JWT payload is `{ "id": <user id>, "role": "<role>" }`.

| # | Method | Endpoint | Access |
|---|---|---|---|
| 1 | POST | `/auth/signup` | Public |
| 2 | POST | `/auth/login` | Public |
| 3 | POST | `/events` | Organizer |
| 4 | GET | `/events` · `/events?search=term` | Public |
| 5 | GET | `/events/:id` | Public |
| 6 | PATCH | `/events/:id` | Organizer (owner) |
| 7 | DELETE | `/events/:id` | Organizer (owner) |
| 8 | POST | `/bookings` | Attendee or organizer (not for their own event) |
| 9 | GET | `/bookings` | Any authenticated user (own bookings) |
| 10 | PATCH | `/bookings/:id/cancel` | Booking owner |

### Response envelopes

```json
// success
{ "success": true, "message": "Operation description", "data": {} }

// error
{ "success": false, "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }] }
```
Business-rule errors return a clear `message`. The `errors` array is included only for field-level validation failures. Stack traces and raw SQL errors are never exposed.

---

### 1. Register — `POST /api/v1/auth/signup`
`role` is optional and defaults to `attendee`. Allowed values: `attendee`, `organizer`.
```json
{ "name": "Sarah Connor", "email": "sarah@eventhive.com", "password": "securePassword123", "role": "organizer" }
```
**201 Created**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com", "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z", "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```
Errors: `400` validation · `409` email already registered

### 2. Login — `POST /api/v1/auth/login`
```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```
**200 OK**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com", "role": "organizer" }
  }
}
```
Errors: `400` validation · `401` `"Invalid email or password"` (the same message for a wrong email or a wrong password)

### 3. Create Event — `POST /api/v1/events` 🔒 organizer
`organizer_id` is taken from the token, never from the body. `available_seats` starts equal to `total_seats`.
```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```
**201 Created**
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1, "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech", "date": "2026-12-10T10:00:00.000Z", "location": "Dhaka Tech Hub",
    "total_seats": 50, "available_seats": 50, "price": "1500.00", "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z", "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
Errors: `400` validation · `401` missing/invalid token · `403` caller is not an organizer

### 4. Get All Events — `GET /api/v1/events?search=TypeScript`
`search` is optional and does a case-insensitive partial match (`ILIKE`) on title or description. Results are ordered newest first by `created_at`.

**200 OK** returns `{ "success": true, "message": "Events retrieved successfully", "data": [ <event>, ... ] }`. An empty result returns `"data": []`.

### 5. Get Single Event — `GET /api/v1/events/:id`
**200 OK** returns the event fields plus a nested `organizer`:
```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1, "title": "TypeScript Advanced Architecture", "...": "...",
    "price": "1500.00", "organizer_id": 1,
    "organizer": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com" },
    "created_at": "2026-11-15T10:30:00.000Z", "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
Errors: `400` invalid id · `404` event not found

### 6. Update Event — `PATCH /api/v1/events/:id` 🔒 organizer (owner)
Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. At least one is required, and only the fields you send are changed.
```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```
**Seat rule:** `sold` is the sum of `tickets_booked` over confirmed bookings. When `total_seats` is sent, `available_seats = total_seats − sold`; if that would be negative, the request fails with `400`. Without `total_seats`, `available_seats` is unchanged. A price change affects only future bookings.

**200 OK** returns `"message": "Event updated successfully"` with the full updated event.

Errors: `400` validation / empty body / total_seats below tickets sold · `401` · `403` not the owner · `404` event not found

### 7. Delete Event — `DELETE /api/v1/events/:id` 🔒 organizer (owner)
The request is rejected with `400` if the event has any **confirmed** bookings. Otherwise the event is deleted, and its cancelled bookings are removed with it (cascade).

**200 OK**
```json
{ "success": true, "message": "Event deleted successfully", "data": null }
```
Errors: `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

### 8. Book Tickets — `POST /api/v1/bookings` 🔒 attendee / organizer
```json
{ "event_id": 1, "tickets_booked": 2 }
```
Checks run in this order: event exists (`404`) → caller is not the event's organizer (`403`) → event hasn't started (`400`) → enough seats (`400`). Then `total_price = price × tickets`, `available_seats` is decremented, and the booking is saved as `confirmed`.

**201 Created**
```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1, "event_id": 1, "attendee_id": 2, "tickets_booked": 2,
    "total_price": "3000.00", "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z", "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```
Errors: `400` validation / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

### 9. My Bookings — `GET /api/v1/bookings` 🔒 any user
Returns only the caller's bookings, newest first.

**200 OK**
```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": { "id": 1, "title": "TypeScript Masterclass", "date": "2026-12-10T10:00:00.000Z", "location": "Dhaka Tech Hub" },
      "tickets_booked": 2, "total_price": "3000.00", "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```
Errors: `401` missing/invalid token

### 10. Cancel Booking — `PATCH /api/v1/bookings/:id/cancel` 🔒 booking owner
Checks run in this order: booking exists (`404`) → caller owns it (`403`) → not already cancelled (`409`) → event hasn't started (`400`). The status becomes `cancelled` and the seats return to the event.

**200 OK** returns `"message": "Booking cancelled successfully"` with the booking (`"status": "cancelled"`).

Errors: `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

---

## 🚦 Status Codes

| Code | When |
|---|---|
| 200 | Successful GET / PATCH / DELETE |
| 201 | Resource created |
| 400 | Validation failure, invalid id, malformed JSON, insufficient seats, past event, `total_seats` below tickets sold, delete blocked by confirmed bookings |
| 401 | Missing, malformed, expired or invalid token; wrong login credentials |
| 403 | Wrong role, not the owner, organizer booking own event |
| 404 | Event or booking not found, unknown route |
| 409 | Email already registered, booking already cancelled |
| 500 | Unexpected server error (details are logged, never returned) |

---

## ⚗️ Project SENKU — the signature

A small personal layer that never touches the graded response bodies:

- **Boot banner.** The server prints a SENKU box with its version and port on startup.
- **Lab logger.** Every request is logged as `⚗️ [SENKU <time>] METHOD /path → status (ms)`.
- **Signature header.** Every response carries `X-Crafted-By: Prohor | Project SENKU`.
- **Named internals.** The `senku_touch_updated_at()` trigger and the `src/utils/senku.ts` module.
- **File headers.** Each source file opens with a `⚗️ Project SENKU` line describing its role.

*"Science is about building things one step at a time, and so is this API."*

---

**Author:** Md. Sybeen Abrar Prohor · BRAC University CSE · License: MIT
