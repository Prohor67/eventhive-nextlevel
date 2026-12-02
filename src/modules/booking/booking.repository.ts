/* ⚗️ Project SENKU · EventHive — booking data access (raw, parameterized SQL) */
import { pool, Queryable } from "../../config/db";
import { BookingRow, UserBookingView } from "./booking.interface";

const BOOKING_COLUMNS = `id, event_id, attendee_id, tickets_booked, total_price,
  status, created_at, updated_at`;

interface BookingEventJoinRow {
  id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingRow["status"];
  created_at: Date;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
}

export const bookingRepository = {
  /**
   * total_price = event.price * tickets_booked, computed in PostgreSQL NUMERIC
   * so there is no floating-point drift.
   */
  async create(db: Queryable, eventId: number, attendeeId: number, tickets: number): Promise<BookingRow> {
    const { rows } = await db.query<BookingRow>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       SELECT e.id, $2::int, $3::int, e.price * $3::int, 'confirmed'
         FROM events e
        WHERE e.id = $1
       RETURNING ${BOOKING_COLUMNS}`,
      [eventId, attendeeId, tickets],
    );
    return rows[0]!;
  },

  async findById(db: Queryable, id: number, lock = false): Promise<BookingRow | null> {
    const { rows } = await db.query<BookingRow>(
      `SELECT ${BOOKING_COLUMNS} FROM bookings WHERE id = $1${lock ? " FOR UPDATE" : ""}`,
      [id],
    );
    return rows[0] ?? null;
  },

  async findByAttendee(attendeeId: number): Promise<UserBookingView[]> {
    const { rows } = await pool.query<BookingEventJoinRow>(
      `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
              e.id       AS event_id,
              e.title    AS event_title,
              e.date     AS event_date,
              e.location AS event_location
         FROM bookings b
         JOIN events   e ON e.id = b.event_id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC, b.id DESC`,
      [attendeeId],
    );

    return rows.map((row) => ({
      id: row.id,
      event: {
        id: row.event_id,
        title: row.event_title,
        date: row.event_date,
        location: row.event_location,
      },
      tickets_booked: row.tickets_booked,
      total_price: row.total_price,
      status: row.status,
      created_at: row.created_at,
    }));
  },

  async markCancelled(db: Queryable, id: number): Promise<BookingRow> {
    const { rows } = await db.query<BookingRow>(
      `UPDATE bookings
          SET status = 'cancelled'
        WHERE id = $1
        RETURNING ${BOOKING_COLUMNS}`,
      [id],
    );
    return rows[0]!;
  },
};
