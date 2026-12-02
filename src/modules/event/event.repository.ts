/* ⚗️ Project SENKU · EventHive — event data access (raw, parameterized SQL) */
import { pool, Queryable } from "../../config/db";
import { CreateEventInput, EventRow, EventWithOrganizer, UpdateEventInput } from "./event.interface";

export const EVENT_COLUMNS = `id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id, created_at, updated_at`;

/** Whitelist of columns PATCH may touch. Column names never come from user input. */
const UPDATABLE_COLUMNS = ["title", "description", "category", "date", "location", "total_seats", "price"] as const;

/** Escape LIKE wildcards so a search for "50%" matches literally. */
const escapeLike = (value: string): string => value.replace(/[\\%_]/g, (ch) => `\\${ch}`);

interface EventOrganizerJoinRow extends EventRow {
  organizer_name: string;
  organizer_email: string;
}

export const eventRepository = {
  async create(input: CreateEventInput, organizerId: number): Promise<EventRow> {
    const { rows } = await pool.query<EventRow>(
      `INSERT INTO events
         (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
       VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
       RETURNING ${EVENT_COLUMNS}`,
      [
        input.title,
        input.description,
        input.category,
        input.date,
        input.location,
        input.total_seats,
        input.price,
        organizerId,
      ],
    );
    return rows[0]!;
  },

  async findAll(search?: string): Promise<EventRow[]> {
    if (search) {
      const { rows } = await pool.query<EventRow>(
        `SELECT ${EVENT_COLUMNS}
           FROM events
          WHERE title ILIKE $1 OR description ILIKE $1
          ORDER BY created_at DESC, id DESC`,
        [`%${escapeLike(search)}%`],
      );
      return rows;
    }

    const { rows } = await pool.query<EventRow>(
      `SELECT ${EVENT_COLUMNS}
         FROM events
        ORDER BY created_at DESC, id DESC`,
    );
    return rows;
  },

  async findByIdWithOrganizer(id: number): Promise<EventWithOrganizer | null> {
    const { rows } = await pool.query<EventOrganizerJoinRow>(
      `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
              e.total_seats, e.available_seats, e.price, e.organizer_id,
              e.created_at, e.updated_at,
              u.name  AS organizer_name,
              u.email AS organizer_email
         FROM events e
         JOIN users  u ON u.id = e.organizer_id
        WHERE e.id = $1`,
      [id],
    );
    const row = rows[0];
    if (!row) return null;

    // Shape the nested organizer object exactly as the spec shows.
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      category: row.category,
      date: row.date,
      location: row.location,
      total_seats: row.total_seats,
      available_seats: row.available_seats,
      price: row.price,
      organizer_id: row.organizer_id,
      organizer: {
        id: row.organizer_id,
        name: row.organizer_name,
        email: row.organizer_email,
      },
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  },

  /** Locks the event row for the rest of the transaction (prevents seat races). */
  async findByIdForUpdate(db: Queryable, id: number): Promise<EventRow | null> {
    const { rows } = await db.query<EventRow>(
      `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1 FOR UPDATE`,
      [id],
    );
    return rows[0] ?? null;
  },

  /** Sum of tickets_booked across the event's confirmed bookings. */
  async countSoldTickets(db: Queryable, eventId: number): Promise<number> {
    const { rows } = await db.query<{ sold: number }>(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
         FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId],
    );
    return rows[0]?.sold ?? 0;
  },

  async hasConfirmedBookings(db: Queryable, eventId: number): Promise<boolean> {
    const { rows } = await db.query<{ exists: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed'
       ) AS exists`,
      [eventId],
    );
    return rows[0]?.exists ?? false;
  },

  /**
   * Dynamic PATCH: only provided fields go into SET, every value stays parameterized.
   * `availableSeats` is passed only when total_seats changed.
   */
  async update(db: Queryable, id: number, input: UpdateEventInput, availableSeats?: number): Promise<EventRow> {
    const setClauses: string[] = [];
    const values: unknown[] = [];

    for (const column of UPDATABLE_COLUMNS) {
      const value = input[column];
      if (value !== undefined) {
        values.push(value);
        setClauses.push(`${column} = $${values.length}`);
      }
    }

    if (availableSeats !== undefined) {
      values.push(availableSeats);
      setClauses.push(`available_seats = $${values.length}`);
    }

    values.push(id);
    const { rows } = await db.query<EventRow>(
      `UPDATE events
          SET ${setClauses.join(", ")}
        WHERE id = $${values.length}
        RETURNING ${EVENT_COLUMNS}`,
      values,
    );
    return rows[0]!;
  },

  async adjustAvailableSeats(db: Queryable, eventId: number, delta: number): Promise<void> {
    await db.query(
      `UPDATE events SET available_seats = available_seats + $1 WHERE id = $2`,
      [delta, eventId],
    );
  },

  async delete(db: Queryable, id: number): Promise<void> {
    // Remaining cancelled bookings go with it (ON DELETE CASCADE).
    await db.query(`DELETE FROM events WHERE id = $1`, [id]);
  },
};
