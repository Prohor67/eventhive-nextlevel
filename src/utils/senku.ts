/* ⚗️ Project SENKU — the personal signature layer of EventHive.
 *
 * "This is exciting... ten billion percent!"
 *
 * Everything here is cosmetic/diagnostic and deliberately stays OUT of the
 * graded response bodies: a boot banner, a tagged logger and a signature
 * header. Crafted by Md. Sybeen Abrar Prohor.
 */
import { NextFunction, Request, Response } from "express";

export const SENKU = {
  codename: "SENKU",
  project: "EventHive",
  author: "Prohor",
  version: "1.0.0",
  motto: "Ten billion percent operational.",
} as const;

const stamp = (): string => new Date().toISOString();

export const senkuLog = {
  info: (msg: string): void => console.log(`⚗️  [SENKU ${stamp()}] ${msg}`),
  warn: (msg: string): void => console.warn(`⚠️  [SENKU ${stamp()}] ${msg}`),
  error: (msg: string, err?: unknown): void => console.error(`💥 [SENKU ${stamp()}] ${msg}`, err ?? ""),
};

export const printBanner = (port: number): void => {
  const rows = [
    `Project ${SENKU.codename} · ${SENKU.project} API v${SENKU.version}`,
    `crafted by ${SENKU.author}`,
    `listening on port ${port}`,
    SENKU.motto,
  ];
  const width = Math.max(...rows.map((r) => r.length)) + 4;
  const bar = "═".repeat(width);
  console.log(`╔${bar}╗`);
  for (const row of rows) console.log(`║  ${row.padEnd(width - 2)}║`);
  console.log(`╚${bar}╝`);
};

/** Stamps every response with the signature header and logs it with its duration. */
export const senkuSignature = (req: Request, res: Response, next: NextFunction): void => {
  const started = process.hrtime.bigint();
  res.setHeader("X-Crafted-By", `${SENKU.author} | Project ${SENKU.codename}`);

  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    senkuLog.info(`${req.method} ${req.originalUrl} → ${res.statusCode} (${ms.toFixed(1)}ms)`);
  });

  next();
};
