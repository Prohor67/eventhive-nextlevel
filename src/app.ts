/* ⚗️ Project SENKU · EventHive — Express 5 application assembly */
import express, { Application, Request, Response } from "express";
import cors from "cors";
import { authRoutes } from "./modules/auth/auth.route";
import { eventRoutes } from "./modules/event/event.route";
import { bookingRoutes } from "./modules/booking/booking.route";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";
import { SENKU, senkuSignature } from "./utils/senku";

const app: Application = express();

app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use(senkuSignature);

// Health / welcome probe (useful for Render health checks)
app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: `EventHive API is running. ${SENKU.motto}`,
    data: { codename: SENKU.codename, version: SENKU.version, base_path: "/api/v1" },
  });
});

// API v1
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);

// Fallbacks
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
