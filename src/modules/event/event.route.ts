/* ⚗️ Project SENKU · EventHive — /api/v1/events */
import { Router } from "express";
import { auth } from "../../middleware/auth.middleware";
import { validateBody } from "../../middleware/validate.middleware";
import { eventController } from "./event.controller";
import { createEventSchema, updateEventSchema } from "./event.validation";

const router = Router();

// Public
router.get("/", eventController.list);
router.get("/:id", eventController.getById);

// Organizer only (ownership is checked in the service: 404 first, then 403)
router.post("/", auth("organizer"), validateBody(createEventSchema), eventController.create);
router.patch("/:id", auth("organizer"), validateBody(updateEventSchema), eventController.update);
router.delete("/:id", auth("organizer"), eventController.remove);

export const eventRoutes = router;
