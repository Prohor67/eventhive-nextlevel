/* ⚗️ Project SENKU · EventHive — event business logic */
import { withTransaction } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { AuthUser } from "../../types/auth.types";
import { eventRepository } from "./event.repository";
import { CreateEventInput, EventRow, EventWithOrganizer, UpdateEventInput } from "./event.interface";

const EVENT_NOT_FOUND = "Event not found";
const NOT_OWNER = "Forbidden: you can only modify events you organize";

export const eventService = {
  async create(input: CreateEventInput, user: AuthUser): Promise<EventRow> {
    // organizer_id comes from the verified JWT, never from the body.
    return eventRepository.create(input, user.id);
  },

  async list(search?: string): Promise<EventRow[]> {
    return eventRepository.findAll(search);
  },

  async getById(id: number): Promise<EventWithOrganizer> {
    const event = await eventRepository.findByIdWithOrganizer(id);
    if (!event) throw AppError.notFound(EVENT_NOT_FOUND);
    return event;
  },

  async update(id: number, input: UpdateEventInput, user: AuthUser): Promise<EventRow> {
    return withTransaction(async (client) => {
      // 1) exists? (404)  2) owner? (403)
      const event = await eventRepository.findByIdForUpdate(client, id);
      if (!event) throw AppError.notFound(EVENT_NOT_FOUND);
      if (event.organizer_id !== user.id) throw AppError.forbidden(NOT_OWNER);

      // Seat adjustment rule: available = new_total - sold (only when total_seats is sent).
      let availableSeats: number | undefined;
      if (input.total_seats !== undefined) {
        const sold = await eventRepository.countSoldTickets(client, id);
        availableSeats = input.total_seats - sold;
        if (availableSeats < 0) {
          throw AppError.badRequest(
            `total_seats cannot be lower than the ${sold} ticket(s) already sold for this event`,
          );
        }
      }

      return eventRepository.update(client, id, input, availableSeats);
    });
  },

  async remove(id: number, user: AuthUser): Promise<void> {
    await withTransaction(async (client) => {
      const event = await eventRepository.findByIdForUpdate(client, id);
      if (!event) throw AppError.notFound(EVENT_NOT_FOUND);
      if (event.organizer_id !== user.id) throw AppError.forbidden(NOT_OWNER);

      if (await eventRepository.hasConfirmedBookings(client, id)) {
        throw AppError.badRequest(
          "Cannot delete an event that has confirmed bookings. Booking history must be preserved.",
        );
      }

      await eventRepository.delete(client, id);
    });
  },
};
