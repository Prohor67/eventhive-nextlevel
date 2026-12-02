/* ⚗️ Project SENKU · EventHive — event request schemas (Zod) */
import { z } from "zod";

const PG_INT_MAX = 2_147_483_647;
const MAX_PRICE = 99_999_999.99; // NUMERIC(10,2)

const text = (label: string, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

const eventFields = {
  title: text("Title", 255),
  description: text("Description", 5000),
  category: text("Category", 100),
  date: z
    .string({ error: "Date is required" })
    .trim()
    .min(1, "Date is required")
    .refine((value: string) => !Number.isNaN(Date.parse(value)), "Must be a valid date/time (ISO 8601)"),
  location: text("Location", 255),
  total_seats: z
    .number({ error: "Total seats must be a number" })
    .int("Total seats must be a whole number")
    .min(1, "Total seats must be greater than 0")
    .max(PG_INT_MAX, "Total seats is too large"),
  price: z
    .number({ error: "Price must be a number" })
    .min(0, "Price must be 0 or greater")
    .max(MAX_PRICE, "Price is too large")
    .refine(
      (value: number) => Math.abs(Math.round(value * 100) - value * 100) < 1e-6,
      "Price can have at most 2 decimal places",
    ),
};

export const createEventSchema = z.object(eventFields);

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((data: Record<string, unknown>) => Object.values(data).some((value) => value !== undefined), {
    message:
      "At least one updatable field is required (title, description, category, date, location, total_seats, price)",
    path: ["body"],
  });
