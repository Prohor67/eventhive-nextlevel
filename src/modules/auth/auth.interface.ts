/* ⚗️ Project SENKU · EventHive — auth module types */
import { UserRole } from "../../types/auth.types";

/** Full row, including the password hash. Never send this to a client. */
export interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

/** Safe public shape returned by signup. */
export type PublicUser = Omit<UserRow, "password">;

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginInput {
  email: string;
  password: string;
}
