/* ⚗️ Project SENKU · EventHive — booking HTTP handlers */
import { Request, Response } from "express";
import { getAuthUser } from "../../middleware/auth.middleware";
import { parseId } from "../../utils/parseId";
import { sendResponse } from "../../utils/sendResponse";
import { bookingService } from "./booking.service";
import { CreateBookingInput } from "./booking.interface";

export const bookingController = {
  async create(req: Request, res: Response): Promise<void> {
    const booking = await bookingService.create(req.body as CreateBookingInput, getAuthUser(req));
    sendResponse(res, 201, "Tickets booked successfully", booking);
  },

  async listMine(req: Request, res: Response): Promise<void> {
    const bookings = await bookingService.listMine(getAuthUser(req));
    sendResponse(res, 200, "Bookings retrieved successfully", bookings);
  },

  async cancel(req: Request, res: Response): Promise<void> {
    const booking = await bookingService.cancel(parseId(req.params.id), getAuthUser(req));
    sendResponse(res, 200, "Booking cancelled successfully", booking);
  },
};
