# EventHive API

Backend for an event and ticket booking platform. Organizers can create and manage events, and users can search events, book tickets and cancel their bookings. Seat counts and ticket prices are handled automatically.

Built for Next Level Software Development, Mission 02 (Assignment 2).

- **Live URL:** [URL](https://eventhive-senku.onrender.com/)
- **GitHub:** [Repo](https://github.com/Prohor67/eventhive-nextlevel) 
- **Interview video:** [Video](https://youtu.be/gFdJVpCKiXM?si=RcRlIZw1wgc36IEI)

## Tech stack

- Node.js 22 + TypeScript (strict mode)
- Express 5
- PostgreSQL (NeonDB) with the `pg` driver. Raw SQL with parameterized queries, no ORM.
- bcrypt for password hashing
- jsonwebtoken for auth
- Zod for request validation
- Deployed on Render

## Project structure

I used a modular structure where each feature has its own folder with route, controller, service and repository files.

```
src/
  app.ts
  server.ts
  config/       db.ts, env.ts
  db/           schema.ts, init.ts
  middleware/   auth, validation, error handler
  types/        express.d.ts (adds req.user)
  utils/        AppError, jwt, response helper
  modules/
    auth/
    event/
    booking/
database/
  schema.sql
```

## Running locally

You need Node.js 22+ and a PostgreSQL database. I used a free NeonDB project.

```bash
git clone https://github.com/Prohor67/eventhive-nextlevel.git
cd eventhive-nextlevel
npm install
```

Create a `.env` file in the root (you can copy `.env.example`):

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
PORT=5000
```

Then start the server:

```bash
npm run dev
```

The tables are created automatically when the server starts. If you want to create them manually, run `database/schema.sql` in your database.

Other scripts:
- `npm run build`: compile to `dist/`
- `npm start`: run the compiled build

## Database

There are three tables: `users`, `events` and `bookings`.

- `users.email` is unique, and `role` can only be `attendee` or `organizer`.
- `events.total_seats` must be more than 0, and `available_seats` stays between 0 and `total_seats`.
- `bookings.status` is either `confirmed` or `cancelled`.
- `updated_at` is updated automatically by a trigger.
- Deleting an event also deletes its cancelled bookings (cascade).

## Authentication

Login returns a JWT with `{ id, role }` in the payload. Protected routes need the token in the `Authorization` header. Both of these work:

```
Authorization: Bearer <token>
Authorization: <token>
```

- No token, or an invalid or expired token, gives `401`.
- A valid token with the wrong role gives `403`.

## API Endpoints

Base URL: `/api/v1`

| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/signup | Public |
| POST | /auth/login | Public |
| POST | /events | Organizer |
| GET | /events | Public |
| GET | /events/:id | Public |
| PATCH | /events/:id | Organizer (own event) |
| DELETE | /events/:id | Organizer (own event) |
| POST | /bookings | Attendee / Organizer |
| GET | /bookings | Logged in user |
| PATCH | /bookings/:id/cancel | Booking owner |

All responses follow this format:

```json
{ "success": true, "message": "...", "data": {} }
```

Errors:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

### 1. Signup

`POST /api/v1/auth/signup`

`role` is optional (default `attendee`).

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

Response `201`:

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` invalid data, `409` email already exists

### 2. Login

`POST /api/v1/auth/login`

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

Response `200`:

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

Errors: `400` invalid data, `401` wrong email or password

### 3. Create event

`POST /api/v1/events` (organizer only)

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

Response `201`:

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

`organizer_id` is taken from the token, not the body.

Errors: `400`, `401`, `403` (not an organizer)

### 4. Get all events

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript`

`search` matches the title or description (case-insensitive). Results are sorted newest first. If nothing matches, `data` is an empty array.

Response `200`:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

### 5. Get single event

`GET /api/v1/events/:id`

Same as above, plus the organizer's details:

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com" },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` invalid id, `404` not found

### 6. Update event

`PATCH /api/v1/events/:id` (only the organizer who created it)

Send only the fields you want to change. Allowed fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```

If `total_seats` changes, available seats are recalculated as `new total - tickets already sold`. If the new total is less than the tickets sold, the request fails with `400`. Changing the price doesn't affect existing bookings.

Response `200` (no tickets sold yet):

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

Errors: `400` (empty body, invalid data, or seats below tickets sold), `401`, `403` not the owner, `404`

### 7. Delete event

`DELETE /api/v1/events/:id` (only the organizer who created it)

An event can't be deleted while it has confirmed bookings.

Response `200`:

```json
{ "success": true, "message": "Event deleted successfully", "data": null }
```

Errors: `400` has confirmed bookings, `401`, `403`, `404`

### 8. Book tickets

`POST /api/v1/bookings`

```json
{ "event_id": 1, "tickets_booked": 2 }
```

Checks, in order:
- the event exists (`404`)
- you're not the organizer of this event (`403`)
- the event date hasn't passed (`400`)
- there are enough seats (`400`)

The total price is calculated as `price × tickets`, and the available seats go down.

Response `201`:

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

### 9. My bookings

`GET /api/v1/bookings`

Returns the logged in user's bookings, newest first.

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

Errors: `401`

### 10. Cancel booking

`PATCH /api/v1/bookings/:id/cancel`

Only the user who made the booking can cancel it. The seats go back to the event.

Response `200`:

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

Errors: `400` invalid id or event already passed, `401`, `403` not your booking, `404` not found, `409` already cancelled

## Status codes

| Code | When |
|---|---|
| 200 | Success |
| 201 | Created |
| 400 | Bad input or a business rule failed |
| 401 | Not logged in / bad token |
| 403 | Not allowed |
| 404 | Not found |
| 409 | Duplicate email or already cancelled |
| 500 | Server error |

## Deployment

- The database is on NeonDB. I created a project and used its connection string as `DATABASE_URL`.
- The API is on Render as a web service:
  - Build command: `npm install && npm run build`
  - Start command: `npm start`
  - Environment variables: the same ones as `.env`

---

Md. Sybeen Abrar Prohor
