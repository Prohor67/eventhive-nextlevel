/* ⚗️ Project SENKU · EventHive — event HTTP handlers */
import { Request, Response } from "express";
import { getAuthUser } from "../../middleware/auth.middleware";
import { parseId } from "../../utils/parseId";
import { sendResponse } from "../../utils/sendResponse";
import { eventService } from "./event.service";
import { CreateEventInput, UpdateEventInput } from "./event.interface";

/** ?search=... may arrive as a string, an array, or not at all. */
const readSearch = (raw: unknown): string | undefined => {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
};

export const eventController = {
  async create(req: Request, res: Response): Promise<void> {
    const event = await eventService.create(req.body as CreateEventInput, getAuthUser(req));
    sendResponse(res, 201, "Event created successfully", event);
  },

  async list(req: Request, res: Response): Promise<void> {
    const events = await eventService.list(readSearch(req.query.search));
    sendResponse(res, 200, "Events retrieved successfully", events);
  },

  async getById(req: Request, res: Response): Promise<void> {
    const event = await eventService.getById(parseId(req.params.id));
    sendResponse(res, 200, "Event retrieved successfully", event);
  },

  async update(req: Request, res: Response): Promise<void> {
    const id = parseId(req.params.id);
    const event = await eventService.update(id, req.body as UpdateEventInput, getAuthUser(req));
    sendResponse(res, 200, "Event updated successfully", event);
  },

  async remove(req: Request, res: Response): Promise<void> {
    await eventService.remove(parseId(req.params.id), getAuthUser(req));
    sendResponse(res, 200, "Event deleted successfully", null);
  },
};
