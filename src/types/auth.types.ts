/* ⚗️ Project SENKU · EventHive — shared auth types */

export type UserRole = "attendee" | "organizer";

/** Decoded JWT payload, attached to req.user by the auth middleware. */
export interface AuthUser {
  id: number;
  role: UserRole;
}
