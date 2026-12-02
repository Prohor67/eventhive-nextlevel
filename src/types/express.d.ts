/* ⚗️ Project SENKU · EventHive — extend Express Request with `user`
 * Lets `req.user` compile under strict mode after the auth middleware runs.
 */
import { AuthUser } from "./auth.types";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
