/* ⚗️ Project SENKU · EventHive — auth data access (raw, parameterized SQL) */
import { pool } from "../../config/db";
import { PublicUser, SignupInput, UserRow } from "./auth.interface";

const PUBLIC_COLUMNS = "id, name, email, role, created_at, updated_at";

export const authRepository = {
  async findByEmail(email: string): Promise<UserRow | null> {
    const { rows } = await pool.query<UserRow>(
      `SELECT id, name, email, password, role, created_at, updated_at
         FROM users
        WHERE email = $1`,
      [email],
    );
    return rows[0] ?? null;
  },

  async create(input: SignupInput): Promise<PublicUser> {
    const { rows } = await pool.query<PublicUser>(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING ${PUBLIC_COLUMNS}`,
      [input.name, input.email, input.password, input.role],
    );
    return rows[0]!;
  },
};
