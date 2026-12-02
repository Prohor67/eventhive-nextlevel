/* ⚗️ Project SENKU · EventHive — strict :id path-param parser
 * Accepts only positive integers that fit in a PostgreSQL INTEGER; anything else is 400.
 */
import { AppError } from "./AppError";

const PG_INT_MAX = 2_147_483_647;

export const parseId = (raw: unknown, label = "id"): number => {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!/^\d+$/.test(value)) {
    throw AppError.badRequest(`Invalid ${label}`, [
      { field: label, message: "Must be a positive integer" },
    ]);
  }
  const id = Number(value);
  if (id < 1 || id > PG_INT_MAX) {
    throw AppError.badRequest(`Invalid ${label}`, [
      { field: label, message: "Must be a positive integer" },
    ]);
  }
  return id;
};
