/* ⚗️ Project SENKU · EventHive — schema bootstrapper
 * Called on server boot, and runnable on its own with `npm run db:init`.
 */
import { pool } from "../config/db";
import { SCHEMA_SQL } from "./schema";

export const initDatabase = async (): Promise<void> => {
  await pool.query(SCHEMA_SQL);
};

// Allow `tsx src/db/init.ts` as a standalone script.
if (require.main === module) {
  initDatabase()
    .then(() => {
      console.log("[SENKU] Schema ready — tables, constraints and triggers applied.");
      return pool.end();
    })
    .catch((err: unknown) => {
      console.error("[SENKU] Schema init failed:", err);
      process.exit(1);
    });
}
