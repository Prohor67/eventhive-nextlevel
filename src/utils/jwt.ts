/* ⚗️ Project SENKU · EventHive — JWT helpers
 * Payload is exactly { id, role } as the spec defines.
 */
import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { AuthUser, UserRole } from "../types/auth.types";

export const signToken = (payload: AuthUser): string =>
  jwt.sign({ id: payload.id, role: payload.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  });

const isRole = (value: unknown): value is UserRole => value === "attendee" || value === "organizer";

/** Returns the decoded user, or null for any malformed/expired/invalid token. */
export const verifyToken = (token: string): AuthUser | null => {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded !== "object" || decoded === null) return null;

    const { id, role } = decoded as Record<string, unknown>;
    if (typeof id !== "number" || !Number.isInteger(id) || !isRole(role)) return null;

    return { id, role };
  } catch {
    return null;
  }
};
