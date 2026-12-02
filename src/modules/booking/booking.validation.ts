/* ⚗️ Project SENKU · EventHive — booking request schemas (Zod) */
import { z } from "zod";

const PG_INT_MAX = 2_147_483_647;

export const createBookingSchema = z.object({
  event_id: z
    .number({ error: "event_id is required and must be a number" })
    .int("event_id must be a whole number")
    .min(1, "event_id must be a positive integer")
    .max(PG_INT_MAX, "event_id is too large"),
  tickets_booked: z
    .number({ error: "tickets_booked is required and must be a number" })
    .int("tickets_booked must be a whole number")
    .min(1, "Must be at least 1")
    .max(PG_INT_MAX, "tickets_booked is too large"),
});
