/* ⚗️ Project SENKU · EventHive — authentication & role guard
 * Accepts both `Authorization: Bearer <token>` and `Authorization: <token>`.
 *   missing / malformed / expired / invalid → 401
 *   valid token, wrong role                 → 403
 */
import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import { verifyToken } from "../utils/jwt";
import { AuthUser, UserRole } from "../types/auth.types";

const extractToken = (header: string | undefined): string | null => {
  if (!header) return null;
  const trimmed = header.trim();
  if (trimmed === "") return null;

  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0] ?? null; // raw token
  if (parts.length === 2 && parts[0]?.toLowerCase() === "bearer") return parts[1] ?? null;
  return null; // anything else is malformed
};

export const auth = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const token = extractToken(req.headers.authorization);
    if (!token) {
      throw AppError.unauthorized("Unauthorized: authentication token is missing or malformed");
    }

    const user = verifyToken(token);
    if (!user) {
      throw AppError.unauthorized("Unauthorized: invalid or expired token");
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      throw AppError.forbidden("Forbidden: your role is not allowed to access this resource");
    }

    req.user = user;
    next();
  };
};

/** Narrows req.user for controllers that sit behind `auth()`. */
export const getAuthUser = (req: Request): AuthUser => {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
};
