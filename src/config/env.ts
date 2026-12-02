/* ⚗️ Project SENKU · EventHive — environment loader
 * Fails fast on boot if a required variable is missing.
 */
import dotenv from "dotenv";

dotenv.config({ quiet: true });

const required = (key: string): string => {
  const value = process.env[key];
  if (!value || value.trim() === "") {
    throw new Error(`[SENKU] Missing required environment variable: ${key}`);
  }
  return value;
};

const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  PORT: Number(process.env.PORT ?? 5000),
  DATABASE_URL: required("DATABASE_URL"),
  JWT_SECRET: required("JWT_SECRET"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? "7d",
  // Spec: salt rounds must stay between 8 and 12.
  BCRYPT_SALT_ROUNDS: Number.isInteger(saltRounds) ? Math.min(12, Math.max(8, saltRounds)) : 10,
} as const;
