/* ⚗️ Project SENKU · EventHive — server bootstrap */
import app from "./app";
import { env } from "./config/env";
import { pool } from "./config/db";
import { initDatabase } from "./db/init";
import { printBanner, senkuLog } from "./utils/senku";

const bootstrap = async (): Promise<void> => {
  await pool.query("SELECT 1");
  senkuLog.info("PostgreSQL connection established.");

  await initDatabase();
  senkuLog.info("Schema verified (tables, constraints, triggers).");

  const server = app.listen(env.PORT, () => printBanner(env.PORT));

  const shutdown = (signal: string): void => {
    senkuLog.warn(`${signal} received — shutting down gracefully.`);
    server.close(() => {
      pool.end().finally(() => process.exit(0));
    });
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};

bootstrap().catch((err: unknown) => {
  senkuLog.error("Failed to start the server", err);
  process.exit(1);
});
