/* ⚗️ Project SENKU · EventHive — PostgreSQL pool (native pg, no ORM)
 * Every query in this codebase is parameterized ($1, $2, ...).
 */
import { Pool, PoolClient } from "pg";
import { env } from "./env";

const isLocal = /localhost|127\.0\.0\.1|host=\/|@\/|%2F/i.test(env.DATABASE_URL);

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  // Hosted Postgres (Neon / Supabase / Aiven) requires TLS.
  ssl: isLocal ? false : { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

pool.on("error", (err) => {
  console.error("[SENKU] Unexpected idle client error:", err.message);
});

/**
 * Runs `work` inside a single transaction. Commits on success,
 * rolls back on any thrown error (including AppError), then re-throws.
 */
export const withTransaction = async <T>(work: (client: PoolClient) => Promise<T>): Promise<T> => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

/** Anything that can run a query: the pool or a transaction client. */
export type Queryable = Pick<Pool, "query"> | PoolClient;
