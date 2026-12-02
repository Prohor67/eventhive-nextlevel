/* ⚗️ Project SENKU · EventHive — /api/v1/bookings */
import { Router } from "express";
import { auth } from "../../middleware/auth.middleware";
import { validateBody } from "../../middleware/validate.middleware";
import { bookingController } from "./booking.controller";
import { createBookingSchema } from "./booking.validation";

const router = Router();

router.post("/", auth("attendee", "organizer"), validateBody(createBookingSchema), bookingController.create);
router.get("/", auth(), bookingController.listMine);
router.patch("/:id/cancel", auth(), bookingController.cancel);

export const bookingRoutes = router;
